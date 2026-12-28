;; ============================================================================
;; Keywords
;; ============================================================================

[
  "pub"
  "extern"
  "module"
  "static"
  "type"
  "mut"
  "let"
  "in"
  "if"
  "else"
  "while"
  "match"
  "as"
] @keyword

"fn" @keyword.function

[
  "true"
  "false"
] @constant.builtin

;; ============================================================================
;; Types
;; ============================================================================

(primitive_type) @type.builtin

(type_def (identifier) @type)
(type_path (identifier) @type)
(type_params (identifier) @type.parameter)

(anon_type_item (identifier) @property)

;; ============================================================================
;; Modules & Statics
;; ============================================================================

(module_def (identifier) @module)
(static_def (identifier) @constant)

;; ============================================================================
;; Variables & Patterns
;; ============================================================================

(expr_path (identifier) @variable)

(primitive_pattern (identifier) @variable)
(mut_pattern (identifier) @variable)
(wildcard_pattern) @variable

(fn_arg (primitive_pattern (identifier) @variable.parameter))
(fn_arg (primitive_pattern (mut_pattern (identifier) @variable.parameter)))
(call_arg (identifier) @variable.parameter)

;; ============================================================================
;; Literals
;; ============================================================================

(string_literal) @string
(char_literal) @character
(number_literal) @number
(float_literal) @number
(boolean_literal) @boolean

;; ============================================================================
;; Operators & Punctuation
;; ============================================================================

[
  "="
  "+" "-" "*" "/" "%"
  "==" "!=" "<" ">" "<=" ">="
  "&&" "||" "!" "&"
  ".."
  "->"
  "~"
  "::"
] @operator

[
  "(" ")"
  "[" "]"
  "{" "}"
  ".{"
] @punctuation.bracket

(type_app_open) @punctuation.bracket

[
  "." "," ":" ";"
  "|"
] @punctuation.delimiter

;; ============================================================================
;; Structures & Fields
;; ============================================================================

(struct_init_expr (expr_path (identifier) @type))
(struct_init_field (identifier) @property)
(field_expr (identifier) @property .)
(variant_pattern (identifier) @property)

;; ============================================================================
;; Functions
;; ============================================================================

(fn_def (identifier) @function)

(call_expr
  . (expr_path (identifier) @function.call .))

(call_expr
  . (field_expr (identifier) @function.call .))

(generic_call_expr
  . (expr_path (identifier) @function.call .))

(generic_call_expr
  . (field_expr (identifier) @function.call .))

;; ============================================================================
;; Comments & Errors
;; ============================================================================

(comment) @comment
(ERROR) @error
