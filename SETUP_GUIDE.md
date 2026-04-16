# Developer Setup Guide 🚀

If you have just cloned this repository from GitHub and want to get the AI Document Assistant running on your local machine, follow these step-by-step instructions.

## 1. Prerequisites

Before starting, ensure you have the following installed on your system:
- **Python 3.10 or higher**: [Download Here](https://www.python.org/downloads/)
- **Docker**: Required to run the Permit.io local Policy Decision Point (PDP). [Download Here](https://www.docker.com/products/docker-desktop)
- **Git**: [Download Here](https://git-scm.com/downloads)

---

## 2. Clone the Repository

First, clone the repository to your local machine and navigate into the project folder:

```bash
git clone https://github.com/your-username/AI-document-assistant.git
cd AI-document-assistant
```

---

## 3. Configure Your Environment Variables & API Keys

To keep your credentials secure, the repository does not contain active API keys. You must create your own configuration.

1. **Create the `.env` file**: 
   Copy the provided example file to create your local environment configuration.
   ```bash
   # On macOS/Linux:
   cp env.example .env
   
   # On Windows (PowerShell):
   Copy-Item env.example -Destination .env
   ```

2. **Open the `.env` file and insert your keys**:
   - `OPENAI_API_KEY` (or `GROQ_API_KEY` depending on your LLM provider configuration): Place your AI provider key here.
   - `PERMIT_API_KEY`: You need to create a free account at [Permit.io](https://www.permit.io/), create a workspace, and copy your Environment Secret Key here.
   - `JWT_SECRET_KEY`: Keep this secure. You can generate a random string or leave the default for local testing.

---

## 4. Install Dependencies

It is highly recommended to use a Python virtual environment to isolate the project dependencies.

```bash
# 1. Create a virtual environment
python -m venv .venv

# 2. Activate the virtual environment
# On macOS/Linux:
source .venv/bin/activate
# On Windows:
.venv\Scripts\activate

# 3. Install required packages
pip install -r requirements.txt
```

---

## 5. Launch the Permit.io PDP (Docker)

This application utilizes a true zero-trust 4-perimeter architecture. To evaluate authorization requests locally without network lag, you must run the Permit.io PDP container.

Make sure Docker Desktop is open and running, then execute the following command in your terminal. **Be sure to replace `YOUR_PERMIT_API_KEY_HERE` with your actual Permit.io Environment API key!**

```bash
docker run -it \
  -p 7766:7000 \
  -e PDP_API_KEY=YOUR_PERMIT_API_KEY_HERE \
  -e PDP_DEBUG=True \
  permitio/pdp-v2:latest
```
Wait for the container to log `PDP is ready to receive requests`. 

---

## 6. Start the Backend Server

Open a **new terminal tab** (leave the Docker container running in the previous one), ensure your virtual environment is activated, and start the FastAPI back-end:

```bash
# On Windows:
.\start_server.bat

# On Mac/Linux (or manually):
uvicorn app.api.main:app --reload --host 127.0.0.1 --port 8000
```

---

## 7. Access the Workspace Environment

The application has been configured to serve the fully-styled "Refined Intelligence" front-end directly from the root API endpoint.

Open your browser and navigate to:
👉 **[http://localhost:8000/](http://localhost:8000/)**

### Default Testing Identities
You can log in to the authentication overlay using the mock identities configured in the database:
- **Admin**: `admin@example.com` (Password: `password`)
- **Premium**: `premium@example.com` (Password: `password`)

Happy coding! 🎉
