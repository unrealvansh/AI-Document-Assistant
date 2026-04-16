# AI Document Assistant (College Project Submission)

A web-based document assistant demonstrating how to implement layered security checks using Permit.io for authorization. This project explores the "Four-Perimeter Framework" for securing AI applications, ensuring that access to sensitive operations is strictly controlled based on user roles and document classification.

## Features

- **Document Management**: Upload and manage internal/external documents.
- **AI Operations**: Request the AI to summarize, extract, analyze, or answer questions.
- **Layered Authorization Framework**:
  1. **Prompt Filtering**: Validates user permissions before processing the prompt.
  2. **RAG Data Protection**: Controls which documents are retrieved during query resolution.
  3. **AI Agent Authorization Check**: Intercepts external subsystem access (e.g., translation) to verify Agent identity.
  4. **Response Enforcement**: Ensures final outputs do not violate visibility rules.

---

## Authorization Data Flow 

The following diagram illustrates how user requests move through the backend architecture, highlighting where Permit.io checks (PDP) intercept the data flow to enforce access policies.

```text
       ┌───────────┐
       │   User    │ (Frontend UI)
       └─────┬─────┘
             │ 
             ▼
 ┌───────────────────────┐
 │ Perimeter 1:          │
 │ Prompt Filter         │ ◄─── [Permit.io PDP Check: Can user execute this prompt?]
 │ (check_permission)    │
 └───────────┬───────────┘
             │
             ▼
 ┌───────────────────────┐
 │ Perimeter 2:          │
 │ RAG Document Filter   │ ◄─── [Permit.io PDP Check: Can user read this document?]
 │ (pre/post filtering)  │
 └───────────┬───────────┘
             │
             ▼
 ┌───────────────────────┐
 │ Perimeter 3:          │
 │ AI Authorization      │ ◄─── [Permit.io PDP Check: Can AI Agent access this tool?]
 │ (External tool check) │
 └───────────┬───────────┘
             │
             ▼
        [LLM Processing]
             │
             ▼
 ┌───────────────────────┐
 │ Perimeter 4:          │
 │ Response Enforcement  │ ◄─── [Permit.io PDP Check: Can user view this response?]
 └───────────┬───────────┘
             │
             ▼
       ┌───────────┐
       │   User    │ (Receives clean & authorized response)
       └───────────┘
```

---

## Getting Started

### Prerequisites
- Python 3.10+
- `.env` file configured with `GROQ_API_KEY` and `PERMIT_API_KEY`.
- (Optional) Docker for running Permit.io PDP locally.

### Installation

1. Create a virtual environment and install dependencies:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. Configure environment:
   Copy `.env.example` to `.env` and fill in your keys. Note that this project includes a `mock_llm_stub.py` which acts as a development placeholder. If you do not provide a real API key, the system will use this stub to return placeholder text.

3. Start the application:
   ```bash
   # Windows
   .\start_server.bat
   
   # Or manually
   python run.py
   ```

4. Access the frontend locally by opening `frontend/index.html` or navigating to http://localhost:8000.

## Development Note: LLM Stub
To facilitate development and testing without incurring API costs or risking token limits, this repository uses a mock LLM placeholder located in `app/utils/mock_llm_stub.py`. When deploying to a live endpoint or running comprehensive QA, replace the instantiation in `ai_service.py` with an actual LangChain LLM configuration (e.g., `ChatGroq` or `ChatOpenAI`).
