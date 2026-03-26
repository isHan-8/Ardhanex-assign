# Project Rules

## Language & Types
- All code must be TypeScript with `strict: true` in tsconfig
- No `any` types unless absolutely unavoidable and explicitly justified

## Formatting
- 2-space indentation
- Single quotes
- No semicolons
- File names must be kebab-case (e.g. `contact-router.ts`, `validate-email.ts`)

## Functions
- All functions must have JSDoc comments documenting parameters and return type

## API Responses
All API responses must use this shape:
```ts
{ success: boolean, data?: any, error?: string }
```
- Success: `{ success: true, data: ... }`
- Failure: `{ success: false, error: 'User-friendly message' }`

## Error Handling
- Never expose stack traces or internal error details in responses
- Error messages must be user-friendly
- Log full errors server-side; send only safe messages to clients

## Async
- Use `async/await` exclusively — never callbacks or raw `.then()` chains
