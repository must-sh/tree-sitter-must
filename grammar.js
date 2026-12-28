/**
 * @file Parser for Must programming language.
 * @author Dominik Muc <me@dominikmuc.com>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check
/**
 * Helper function for comma-separated rules, optionally allowing a trailing comma.
 *
 * @param {RuleOrLiteral} rule
 * @returns {ChoiceRule}
 */
function commaSep(rule) {
  return optional(commaSep1(rule));
}

/**
 *
 * @param {RuleOrLiteral} rule
 * @returns {SeqRule}
 */
function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)), optional(','));
}

/**
 * Helper function for rules requiring two or more elements.
 *
 * @param {RuleOrLiteral} rule
 * @returns {SeqRule}
 */
function twoOrMore(rule) {
  return seq(rule, ',', rule, repeat(seq(',', rule)), optional(','));
}

export default grammar({
  name: 'must',

  extras: $ => [
    /\s+/,
    $.comment,
  ],

  rules: {
    // ==== File & Definitions =================================================
    source_file: $ => repeat($._def),

    _def: $ => choice(
      $.fn_def,
      $.type_def,
      $.module_def,
      $.static_def,
    ),

    module_def: $ => seq(
      optional('pub'),
      'module',
      $.identifier,
    ),

    type_def: $ => seq(
      optional('pub'),
      'type',
      $.identifier,
      optional($.type_params),
      '=',
      $._type,
    ),

    type_params: $ => seq(
      '[',
      commaSep($.identifier),
      ']',
    ),

    static_def: $ => seq(
      optional('pub'),
      'static',
      optional('mut'),
      $.identifier,
      ':',
      $._type,
      '=',
      $._expr,
    ),

    fn_def: $ => seq(
      optional('pub'),
      optional('extern'),
      'fn',
      $.identifier,
      optional($.type_params),
      '(',
      commaSep($.fn_arg),
      ')',
      optional(seq('->', $._type)),
      optional(seq('{', $._expr, '}')),
    ),

    fn_arg: $ => seq(
      optional('~'),
      $.primitive_pattern,
      ':',
      $._type,
    ),

    // ==== Lexical Rules ======================================================
    comment: $ => /#[^\n\r]*[\n\r]*/,

    identifier: $ => /[a-zA-Z_][a-zA-Z_0-9]*/,

    number_literal: $ => /0[xX][0-9a-fA-F][0-9a-fA-F_]*|0[bB][01][01_]*|0[oO][0-7][0-7_]*|[0-9][0-9_]*/,

    float_literal: $ => /[0-9]+\.[0-9]+([eE][+-]?[0-9]+)?/,

    string_literal: $ => /"([^"\\\x00-\x1F]|\\(["\\bnfrt\/]|u[a-fA-F0-9]{4}))*"/,

    char_literal: $ => /'([^'\\]|\\.)'/,

    boolean_literal: $ => choice('true', 'false'),

    // The `::[` that starts a type application in an expression. Lexing it as
    // a single token keeps `foo::[T]` distinct from the path `foo::bar`.
    type_app_open: $ => token(seq('::', /\s*/, '[')),

    // ==== Paths ==============================================================
    type_path: $ => seq($.identifier, repeat(seq('::', $.identifier))),

    expr_path: $ => seq($.identifier, repeat(seq('::', $.identifier))),

    // ==== Expressions ========================================================
    _expr: $ => choice(
      $.let_expr,
      $.seq_expr,
      $._expr3,
    ),

    // Expressions allowed as array elements: everything except `let` and `;`
    // sequences, so `[e; N]` is unambiguous.
    _expr3: $ => choice(
      $.if_expr,
      $.while_expr,
      $.match_expr,
      $.assign_expr,
      $.binary_expr,
      $.cast_expr,
      $.unary_expr,
      $.range_expr,
      $.call_expr,
      $.generic_call_expr,
      $.field_expr,
      $.index_expr,
      $.struct_init_expr,
      $.array_expr,
      $.array_repeat_expr,
      $.tuple_expr,
      $.expr_path,
      $.number_literal,
      $.float_literal,
      $.string_literal,
      $.char_literal,
      $.boolean_literal,
    ),

    // Precedence 0
    let_expr: $ => prec.right(0, seq('let', $.pattern, '=', $._expr, 'in', $._expr)),

    // Precedence 1
    seq_expr: $ => prec.right(1, seq($._expr, ';', $._expr)),

    // Precedence 3
    if_expr: $ => prec(3, seq(
      'if', $._expr, '{', $._expr, '}',
      optional(seq('else', '{', $._expr, '}')),
    )),

    while_expr: $ => prec(3, seq('while', $._expr, '{', $._expr, '}')),

    match_expr: $ => prec(3, seq(
      'match', $._expr, '{', commaSep($.match_arm), '}',
    )),

    match_arm: $ => seq($.pattern, '->', $._expr),

    // Precedence 5
    assign_expr: $ => prec.right(5, seq($._expr, '=', $._expr)),

    // Precedence 9, 10, 20, 30 (Binary Operators)
    binary_expr: $ => choice(
      prec.left(9, seq($._expr, choice('&&', '||'), $._expr)),
      prec.left(10, seq($._expr, choice('==', '!=', '<', '>', '<=', '>='), $._expr)),
      prec.left(20, seq($._expr, choice('+', '-'), $._expr)),
      prec.left(30, seq($._expr, choice('*', '/', '%'), $._expr)),
    ),

    // Precedence 32 (Cast)
    cast_expr: $ => prec.left(32, seq($._expr, 'as', $._type)),

    // Precedence 35 (Unary)
    unary_expr: $ => prec(35, seq(choice('*', '&', '!', '-'), $._expr)),

    // Precedence 36 (Range - Binds tighter than Unary, mapped with left associativity)
    range_expr: $ => prec.left(36, seq($._expr, '..', $._expr)),

    // Precedence 40
    call_expr: $ => prec(40, seq($._expr, '(', commaSep($.call_arg), ')')),

    generic_call_expr: $ => prec(40, seq(
      $._expr,
      $.type_app_open,
      commaSep($._type),
      ']',
      '(',
      commaSep($.call_arg),
      ')',
    )),

    call_arg: $ => choice(
      seq('~', $.identifier, '=', $._expr),
      $._expr,
    ),

    field_expr: $ => prec(40, seq($._expr, '.', $.identifier)),

    index_expr: $ => prec(40, seq($._expr, '[', $._expr, ']')),

    struct_init_expr: $ => prec(40, choice(
      seq($.expr_path, '.{', commaSep($.struct_init_field), '}'),
      seq('.{', commaSep($.struct_init_field), '}'),
    )),

    struct_init_field: $ => choice(
      seq($.identifier, '=', $._expr),
      $.identifier,
    ),

    tuple_expr: $ => choice(
      seq('(', ')'),
      seq('(', $._expr, ')'),
      seq('(', twoOrMore($._expr), ')'),
    ),

    array_expr: $ => seq('[', commaSep($._expr3), ']'),

    array_repeat_expr: $ => prec(2, seq('[', $._expr3, ';', $.number_literal, ']')),

    // ==== Patterns ===========================================================
    pattern: $ => choice(
      $.primitive_pattern,
      $.tuple_pattern,
      $.variant_pattern,
    ),

    primitive_pattern: $ => choice(
      $.wildcard_pattern,
      $.identifier,
      $.mut_pattern,
    ),

    wildcard_pattern: $ => '_',

    mut_pattern: $ => seq('mut', $.identifier),

    tuple_pattern: $ => choice(
      seq('(', ')'),
      seq('(', twoOrMore($.pattern), ')'),
    ),

    variant_pattern: $ => seq(
      '.{',
      $.identifier,
      optional(seq('=', $.primitive_pattern)),
      '}',
    ),

    // ==== Types ==============================================================
    _type: $ => choice(
      $.primitive_type,
      $.ref_type,
      $.tuple_type,
      $.anon_type,
      $.named_type,
      $.generic_type,
      $.array_type,
      $.slice_type,
      $.fn_type,
    ),

    primitive_type: $ => choice(
      'i8', 'i16', 'i32', 'i64', 'i128',
      'u8', 'u16', 'u32', 'u64', 'u128',
      'f16', 'f32', 'f64', 'f128',
      'bool',
    ),

    ref_type: $ => seq('&', optional('mut'), $._type),

    tuple_type: $ => choice(
      seq('(', ')'),
      seq('(', twoOrMore($._type), ')'),
    ),

    anon_type: $ => seq(
      '.{',
      optional(seq(
        $.anon_type_item,
        repeat(seq(choice(',', '|'), $.anon_type_item)),
        optional(choice(',', '|')),
      )),
      '}',
    ),

    anon_type_item: $ => choice(
      seq($.identifier, ':', $._type),
      $.identifier,
    ),

    named_type: $ => $.type_path,

    generic_type: $ => prec(1, seq(
      $.type_path,
      '[',
      commaSep($._type),
      ']',
    )),

    array_type: $ => seq('[', $.number_literal, ']', $._type),

    slice_type: $ => seq('[', ']', optional('mut'), $._type),

    fn_type: $ => seq(
      'fn',
      optional($.type_params),
      '(',
      commaSep($.fn_type_arg),
      ')',
      '->',
      $._type,
    ),

    fn_type_arg: $ => choice(
      seq('~', $._type),
      $._type,
    ),
  },
});
