/**
 * @file Parser for Must programming language.
 * @author Dominik Muc <me@dominikmuc.com>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  SEQ: 0,
  ASSIGN: 1,
  LOGICAL_OR: 2,
  LOGICAL_AND: 3,
  COMPARISON: 4,
  ADDITIVE: 5,
  MULTIPLICATIVE: 6,
  UNARY: 7,
  RANGE: 8,
  CALL: 9,
  FIELD: 10,
  CAST: 11,
};

export default grammar({
  name: "must",

  extras: $ => [
    /\s/,
    /#[^\n\r]*/,
  ],

  rules: {
    source_file: $ => repeat($._definition),

    _definition: $ => choice(
      $.fn_def,
      $.struct_def,
      $.import_stmt,
    ),

    // --- Imports ---
    import_stmt: $ => seq('import', $.string_literal),

    // --- Structs ---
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
      $.type
    ),

    // --- Functions ---
    fn_def: $ => choice(
      // Normal or Extern with body
      seq(
        optional('extern'),
        'fn',
        $.identifier,
        '(',
        commaSep($.fn_arg),
        ')',
        optional(seq('->', $.type)),
        '{',
        $.expression,
        '}'
      ),
      // Extern with no body
      seq(
        'extern',
        'fn',
        $.identifier,
        '(',
        commaSep($.fn_arg),
        ')',
        optional(seq('->', $.type)),
        ';'
      )
    ),

    fn_arg: $ => seq($.pattern, ':', $.type),

    // --- Types ---
    type: $ => choice(
      $.primitive_type,
      $.pointer_type,
      $.tuple_type,
      $.array_type,
      $.slice_type,
      $.identifier, // Type variable
    ),

    primitive_type: $ => choice(
      'int8', 'int16', 'int32', 'int64', 'int128',
      'uint8', 'uint16', 'uint32', 'uint64', 'uint128',
      'float16', 'float32', 'float64', 'float128',
      'bool'
    ),

    pointer_type: $ => seq('*', optional('mut'), $.type),
    tuple_type: $ => seq('(', choice(seq($.type, repeat(seq(',', $.type))), optional($.type)), ')'),
    array_type: $ => seq('[', $.integer_literal, ']', $.type),
    slice_type: $ => seq('[', ']', optional('mut'), $.type),

    // --- Expressions (Precedence handled via grammar structure) ---
    expression: $ => choice(
      $.let_expr,
      $.seq_expr,
      $.if_expr,
      $.while_expr,
      $.assign_expr,
      $.logical_or_expr,
      $.logical_and_expr,
      $.comparison_expr,
      $.additive_expr,
      $.multiplicative_expr,
      $.unary_expr,
      $.range_expr,
      $.primary_expr,
    ),

    let_expr: $ => prec.right(-1, seq('let', $.pattern, '=', $.expression, 'in', $.expression)),
    seq_expr: $ => prec.right(PREC.SEQ, seq($.expression, ';', $.expression)),
    if_expr: $ => seq(
      'if', $.expression, '{', $.expression, '}',
      optional(seq('else', '{', $.expression, '}'))
    ),
    while_expr: $ => seq('while', $.expression, '{', $.expression, '}'),

    assign_expr: $ => prec.right(PREC.ASSIGN, seq($.expression, '=', $.expression)),

    logical_or_expr: $ => prec.left(PREC.LOGICAL_OR, seq($.expression, '||', $.expression)),
    logical_and_expr: $ => prec.left(PREC.LOGICAL_AND, seq($.expression, '&&', $.expression)),

    comparison_expr: $ => choice(
      prec.left(PREC.COMPARISON, seq($.expression, choice('==', '!=', '<', '>', '<=', '>='), $.expression)),

    ),

    additive_expr: $ => choice(
      prec.left(PREC.ADDITIVE, seq($.expression, choice('+', '-'), $.expression)),

    ),

    multiplicative_expr: $ => choice(
      prec.left(PREC.MULTIPLICATIVE, seq($.expression, choice('*', '/', '%'), $.expression)),

    ),

    unary_expr: $ => prec.right(PREC.UNARY, choice(
      seq(choice('*', '&', '!', '-'), $.expression),

    )),

    range_expr: $ => prec.left(PREC.RANGE, seq($.expression, '..', $.expression)),

    primary_expr: $ => choice(
      $.tuple_expr,
      $.identifier,
      $.integer_literal,
      $.string_literal,
      $.char_literal,
      $.bool_literal,
      // $.paren_expr,
      $.call_expr,
      $.field_access,
      $.index_expr,
      $.struct_init,
      $.array_expr,
      $.cast_expr,
    ),

    tuple_expr: $ => seq('(', commaSep($.expression), ')'),
    // paren_expr: $ => seq('(', $.expression, ')'),
    call_expr: $ => prec(PREC.CALL, seq($.expression, '(', commaSep($.expression), ')')),
    field_access: $ => prec(PREC.FIELD, seq($.expression, '.', $.identifier)),
    index_expr: $ => prec(PREC.FIELD, seq($.expression, '[', $.expression, ']')),
    struct_init: $ => seq($.identifier, '.{', commaSep($.struct_field_init), '}'),
    struct_field_init: $ => seq($.identifier, '=', $.expression),
    array_expr: $ => seq('[', commaSep($.expression), ']'),
    cast_expr: $ => prec(PREC.CAST, seq($.expression, 'as', $.type)),

    bool_literal: $ => choice('true', 'false'),

    // --- Patterns ---
    pattern: $ => choice(
      $.wildcard_pattern,
      $.tuple_pattern,
      $.identifier_pattern,
      $.mutable_pattern,
    ),

    wildcard_pattern: $ => '_',
    tuple_pattern: $ => seq('(', choice(seq($.pattern, repeat1(seq(',', $.pattern)))), ')'),
    identifier_pattern: $ => $.identifier,
    mutable_pattern: $ => seq('mut', $.identifier),

    // --- Literals & Identifiers ---
    identifier: $ => /[a-zA-Z_][a-zA-Z_0-9]*/,
    integer_literal: $ => /\d+/,
    string_literal: $ => /"([^"\\]|\\.)*"/,
    char_literal: $ => /'([^'\\]|\\.)*'/,
  },
});

/**
 * Helper to match comma separated lists
 *
 * @param {RuleOrLiteral} rule
 * @returns {ChoiceRule}
 */
function commaSep(rule) {
  return optional(seq(rule, repeat(seq(',', rule))));
}
