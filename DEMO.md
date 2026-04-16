# Demonstration Scenarios

To test the multi-perimeter authorization system, the application is pre-loaded with three mock user profiles. You can log into the frontend web interface using the credentials defined in `dependencies.py` to trigger different access control workflows.

### User Roles
- **Admin**: `admin@example.com` / `password`
- **Premium**: `premium@example.com` / `password`
- **Basic**: `basic@example.com` / `password`

---

## Scenario 1: Admin Authorization (Success Flow)

1. Authenticate as `admin@example.com`.
2. Upload a text document.
3. Select the "Analyze" quick action.
4. **Behavior**: 
   - **Perimeter 1 & 2**: Admin inherently has permission to execute standard prompts and read the document.
   - **Perimeter 3 (External Tools)**: The "Analyze" action requests the AI agent to access the external `analyze_service`. Because `ai_agent` is an approved identity in development mode, the authorization check passes.
   - **Result**: The LLM successfully processes the document structure, returning the analysis.

## Scenario 2: Premium User Restricted Access (Authorization Flag)

1. Authenticate as `premium@example.com`.
2. Select a previously uploaded document.
3. Select the "Summarize" check.
4. **Behavior**: 
   - **Perimeter 1**: The user successfully passes the prompt check.
   - **Result**: The AI successfully summarizes the text.
5. Select the "Translate" or "Analyze" quick action.
6. **Behavior**: 
   - **Perimeter 3 Limitation**: The AI agent requires external tool access to fulfill this advanced request, presenting it as an external operation. The authorization fails or is flagged for review depending on your exact Permit PDP settings, prompting a simulated "Authorization Check" warning rather than executing.

## Scenario 3: Basic User Total Restriction (Blocked at Perimeter 1)

1. Authenticate as `basic@example.com`.
2. Select an active document and click "Analyze" or type a detailed extraction prompt.
3. **Behavior**: 
   - **Perimeter 1 (Prompt Filter)**: The system immediately recognizes that basic tier users lack the necessary permissions to request advanced structural analysis.
   - **Result**: The frontend instantly returns a `403 Forbidden` error with the red alert: `Permit.io Blocked: Permission denied`. The request is dropped long before it ever reaches the LLM. 
