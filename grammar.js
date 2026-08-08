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
      $.struct_def,
      $.import_def
    ),

    import_def: $ => seq('import', $.string_literal),

    struct_def: $ => seq(
      'struct',
      $.identifier,
      '{',
      commaSep($.struct_field),
      '}'
    ),

    struct_field: $ => seq(
      $.identifier,
      ':',
      $._type
    ),

    fn_def: $ => seq(
      optional('extern'),
      'fn',
      $.identifier,
      '(',
      commaSep($.fn_arg),
      ')',
      optional(seq('->', $._type)),
      choice(
        seq('{', $._expr, '}'),
        ';'
      )
    ),

    fn_arg: $ => seq(
      $.pattern,
      ':',
      $._type
    ),

    // ==== Lexical Rules ======================================================
    comment: $ => /#[^\n\r]*[\n\r]*/,

    identifier: $ => /[a-zA-Z_][a-zA-Z_0-9]*/,

    number_literal: $ => /[0-9]+/,

    string_literal: $ => /"([^"\\\x00-\x1F]|\\(["\\bnfrt\/]|u[a-fA-F0-9]{4}))*"/,

    char_literal: $ => /'([^'\\]|\\.)'/,

    boolean_literal: $ => choice('true', 'false'),

    // ==== Expressions ========================================================
    _expr: $ => choice(
      $.let_expr,
      $.seq_expr,
      $.if_expr,
      $.while_expr,
      $.assign_expr,
      $.binary_expr,
      $.unary_expr,
      $.range_expr,
      $.tuple_expr,
      $.identifier,
      $.call_expr,
      $.number_literal,
      $.string_literal,
      $.char_literal,
      $.boolean_literal,
      $.field_expr,
      $.index_expr,
      $.struct_init_expr,
      $.array_expr,
      $.cast_expr
    ),

    // Precedence 0
    let_expr: $ => prec.right(0, seq('let', $.pattern, '=', $._expr, 'in', $._expr)),

    // Precedence 1
    seq_expr: $ => prec.right(1, seq($._expr, ';', $._expr)),

    // Precedence 3
    if_expr: $ => prec(3, seq(
      'if', $._expr, '{', $._expr, '}',
      optional(seq('else', '{', $._expr, '}'))
    )),

    while_expr: $ => prec(3, seq('while', $._expr, '{', $._expr, '}')),

    // Precedence 5
    assign_expr: $ => prec.right(5, seq($._expr, '=', $._expr)),

    // Precedence 9, 10, 20, 30 (Binary Operators)
    binary_expr: $ => choice(
      prec.left(9, seq($._expr, choice('&&', '||'), $._expr)),
      prec.left(10, seq($._expr, choice('==', '!=', '<', '>', '<=', '>='), $._expr)),
      prec.left(20, seq($._expr, choice('+', '-'), $._expr)),
      prec.left(30, seq($._expr, choice('*', '/', '%'), $._expr))
    ),

    // Precedence 35 (Unary)
    unary_expr: $ => prec(35, seq(choice('*', '&', '!', '-'), $._expr)),

    // Precedence 36 (Range - Binds tighter than Unary, mapped with left associativity)
    range_expr: $ => prec.left(36, seq($._expr, '..', $._expr)),

    // Precedence 40
    call_expr: $ => prec(40, seq($._expr, '(', commaSep($._expr), ')')),

    field_expr: $ => prec(40, seq($._expr, '.', $.identifier)),

    index_expr: $ => prec(40, seq($._expr, '[', $._expr, ']')),

    struct_init_expr: $ => prec(40, seq($.identifier, '.{', commaSep($.struct_init_field), '}')),

    struct_init_field: $ => seq($.identifier, '=', $._expr),

    cast_expr: $ => prec(40, seq($._expr, 'as', $._type)),

    tuple_expr: $ => choice(
      seq('(', ')'),
      seq('(', $._expr, ')'),
      seq('(', twoOrMore($._expr), ')')
    ),

    array_expr: $ => seq('[', commaSep($._expr), ']'),

    // ==== Patterns ===========================================================
    pattern: $ => choice(
      $.wildcard_pattern,
      $.tuple_pattern,
      $.identifier,
      $.mut_pattern
    ),

    wildcard_pattern: $ => '_',

    mut_pattern: $ => seq('mut', $.identifier),

    tuple_pattern: $ => choice(
      seq('(', ')'),
      seq('(', twoOrMore($.pattern), ')')
    ),

    // ==== Types ==============================================================
    _type: $ => choice(
      $.primitive_type,
      $.pointer_type,
      $.tuple_type,
      $.identifier,
      $.array_type,
      $.slice_type
    ),

    primitive_type: $ => choice(
      'int8', 'int16', 'int32', 'int64', 'int128',
      'uint8', 'uint16', 'uint32', 'uint64', 'uint128',
      'float16', 'float32', 'float64', 'float128',
      'bool'
    ),

    pointer_type: $ => seq('*', optional('mut'), $._type),

    tuple_type: $ => choice(
      seq('(', ')'),
      seq('(', twoOrMore($._type), ')')
    ),

    array_type: $ => seq('[', $.number_literal, ']', $._type),

    slice_type: $ => seq('[', ']', optional('mut'), $._type),
  }
});
