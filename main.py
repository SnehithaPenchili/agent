from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from workflow import run_workflow

app = FastAPI(title="AI Agent Workflow")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RequestPayload(BaseModel):
    text: str

@app.get("/")
def home():
    return {"message": "AI Agent Workflow Running"}

@app.post("/api/process")
async def process_request(payload: RequestPayload):

    if not payload.text.strip():
        raise HTTPException(
            status_code=400,
            detail="Request text cannot be empty"
        )

    result = await run_workflow(payload.text)

    return result