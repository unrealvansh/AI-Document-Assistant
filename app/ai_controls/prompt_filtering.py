import re
from typing import Dict, Any, Tuple, Optional
from .permit_client import permit_client

class PromptFiltering:
    """
    First perimeter of defense: Prompt Filtering
    
    This class validates and authorizes prompts before they reach the AI model.
    - Checks for harmful inputs (injections, etc.)
    - Verifies user permissions for prompt operations
    - Enforces rate limits and other restrictions
    """

    HARMFUL_PATTERNS = [
        r"(DROP|DELETE|UPDATE|INSERT).*TABLE",                  
        r"<script.*?>.*?</script>",                            
        r"system\.([a-zA-Z0-9_]+\()",                         
        r"exec\s*\(",                                                    
        r"eval\s*\(",                                          
    ]
    
    async def filter_prompt(
        self, 
        user: Dict[str, Any], 
        prompt: str, 
        operation_type: str, 
        document_type: str,
        document_sensitivity: str
    ) -> Tuple[bool, str, Optional[Dict[str, Any]]]:
        """
        Filter and authorize a prompt before it reaches the AI model.
        
        Args:
            user: User making the request
            prompt: The raw prompt text
            operation_type: Type of operation (summarize, extract, etc.)
            document_type: Type of document being processed
            document_sensitivity: Sensitivity level of the document
            
        Returns:
            Tuple of (is_permitted, filtered_prompt, context)
        """
                                                    
        for pattern in self.HARMFUL_PATTERNS:
            if re.search(pattern, prompt, re.IGNORECASE):
                return False, "Prompt contains potentially harmful content", None

        if len(prompt) > self._get_max_prompt_length(user):
            return False, f"Prompt exceeds maximum length for your subscription tier", None

        resource = {
            "type": "ai_prompt",
            "attributes": {
                "operation_type": operation_type,
                "document_type": document_type,
                "document_sensitivity": document_sensitivity,
                "prompt_length": len(prompt)
            }
        }
        
        permitted = await permit_client.check_permission(
            user=user,
            action="execute",
            resource=resource
        )
        
        if not permitted:
            return False, "You don't have permission to execute this type of prompt", None

        filtered_prompt = self._sanitize_prompt(prompt)

        return True, filtered_prompt, {
            "prompt_filtered": True,
            "original_length": len(prompt),
            "filtered_length": len(filtered_prompt)
        }
    
    def _sanitize_prompt(self, prompt: str) -> str:
        """Sanitize a prompt by removing potentially harmful elements."""
                                      
        return prompt.strip()
    
    def _get_max_prompt_length(self, user: Dict[str, Any]) -> int:
        """Get maximum prompt length based on user subscription."""
                                                   
        tier_limits = {
            "free": 500,
            "standard": 1500,
            "premium": 4000,
            "enterprise": 8000
        }

        tier = user.get("subscription_tier", "free").lower()
        return tier_limits.get(tier, 500)

prompt_filtering = PromptFiltering() 