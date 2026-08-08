;; ============================================================================
;; Keywords
;; ============================================================================

"fn" @keyword.function
"struct" @keyword
"import" @keyword.import
"extern" @keyword
"let" @keyword
"in" @keyword
"if" @keyword.conditional
"else" @keyword.conditional
"while" @keyword.repeat
"mut" @keyword
"as" @keyword
"true" @constant.builtin
"false" @constant.builtin

;; ============================================================================
;; Functions
;; ============================================================================

;; Function definitions: Match identifier inside fn_def
(fn_def (identifier) @function)

;; Function calls
(call_expr) @function.call

;; ============================================================================
;; Types
;; ============================================================================

(primitive_type) @type

;; Match identifier inside type context
(type (identifier) @type)

;; Pointer and array types
(pointer_type) @type
(array_type) @type
(slice_type) @type
(tuple_type) @type

;; ============================================================================
;; Variables & Patterns
;; ============================================================================

;; Let bindings: Match identifier inside pattern
(let_expr (pattern (identifier_pattern) @variable))
(let_expr (pattern (mutable_pattern) @variable))

;; General variable usage (fallback)
;; This will catch identifiers that are not in type or function definition contexts
(identifier) @variable

;; Patterns
(pattern (identifier_pattern) @variable)
(pattern (mutable_pattern) @variable)
(tuple_pattern) @variable

;; ============================================================================
;; Literals
;; ============================================================================

(string_literal) @string
(char_literal) @string
(integer_literal) @number
(bool_literal) @boolean

;; ============================================================================
;; Operators & Punctuation
;; ============================================================================

;; Assignment and Logic
"=" @operator
"||" @operator
"&&" @operator
".." @operator

;; Comparison
"==" @operator
"!=" @operator
"<" @operator
">" @operator
"<=" @operator
">=" @operator

;; Arithmetic
"+" @operator
"-" @operator
"*" @operator
"/" @operator
"%" @operator

;; Unary
"!" @operator
"&" @operator

;; Delimiters
"->" @operator
":" @punctuation.delimiter
"," @punctuation.delimiter
"." @punctuation.delimiter
"(" @punctuation.bracket
")" @punctuation.bracket
"{" @punctuation.bracket
"}" @punctuation.bracket
"[" @punctuation.bracket
"]" @punctuation.bracket

;; ============================================================================
;; Structures & Fields
;; ============================================================================

(struct_def) @structure
(struct_field) @field
(struct_init) @structure
(field_access) @field
(struct_field_init) @field

;; ============================================================================
;; Comments & Errors
;; ============================================================================

;; (comment) @comment @spell
(ERROR) @error
