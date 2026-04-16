from langchain_community.llms.fake import FakeListLLM

def get_mock_llm():
    """
    Development placeholder - replace with actual LLM API.
    Provides a basic mock response when a live LLM is not configured.
    """
    return FakeListLLM(responses=["This is a mock response from the development stub. Set up an actual LLM in production."])
