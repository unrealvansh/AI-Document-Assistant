# Security Notes

This repository demonstrates security layering concepts using Permit.io. Please review the following security considerations before attempting to adapt this codebase for production.

### Separation of Concerns (Backend vs. Frontend)
A primary component of secure web application design is ensuring sensitive data never reaches the client environment. 

In this application:
- **API Keys & Tokens are Backend-Only**: Credentials such as the `GROQ_API_KEY` and `PERMIT_API_KEY` are strictly loaded in the FastApi backend environment. The vanilla JS frontend (`chat.js`) has no direct access to these AI services or configuration variables.
- **Validation**: All user inputs are passed through multiple Authorization perimeters (ABAC/RBAC) securely in the backend before reaching the LLM logic flow.

### Hardcoded Development Overrides
The file `app/ai_controls/permit_client.py` contains hardcoded overrides for development testing (e.g., explicitly allowing roles like `admin` or identities like `ai_agent` to return `True`). 
**DO NOT** leave these hardcoded bypasses in a production environment. A live environment should rely entirely on dynamic token validation securely querying your Permit.io Policy Decision Point (PDP).
