document.addEventListener('DOMContentLoaded', () => {
    
    // Auto-detect backend URL for deployment
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const API_BASE_URL = isLocalhost ? 'http://localhost:8000' : window.location.origin;

    let authToken = localStorage.getItem('nucleon_token');
    let currentUser = null;
    let documents = [];
    let activeDocumentId = null;

    const authOverlay = document.getElementById('auth-overlay');
    const authForm = document.getElementById('auth-form');
    const authError = document.getElementById('auth-error');
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    
    const userNameDisplay = document.getElementById('user-name-display');
    const avatarIcon = document.getElementById('avatar-icon');
    
    const documentList = document.getElementById('document-list');
    const emptyState = document.getElementById('empty-state');
    
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const uploadProgress = document.getElementById('upload-progress');
    
    const chatFeed = document.getElementById('chat-feed');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const quickActions = document.getElementById('quick-actions');

    const securityToggle = document.getElementById('security-toggle');
    const securityList = document.getElementById('security-list');
    const approvalModal = document.getElementById('approval-modal');

    securityToggle.addEventListener('click', () => {
        securityList.classList.toggle('expanded');
    });

    chatInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
        if(this.value.trim() === '') this.style.height = 'auto';
    });

    chatInput.addEventListener('keydown', function(e) {
        if(e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            chatForm.dispatchEvent(new Event('submit'));
        }
    });

    if (authToken) {
        verifyAndInit();
    }

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        loginBtn.disabled = true;
        loginBtn.innerHTML = 'Signing in...';
        authError.textContent = '';
        
        try {
            const formData = new URLSearchParams();
            formData.append('username', email);
            formData.append('password', password);
            
            const response = await fetch(`${API_BASE_URL}/auth/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });
            
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || 'Authentication failed');
            }
            
            const data = await response.json();
            authToken = data.access_token;
            localStorage.setItem('nucleon_token', authToken);
            
            await verifyAndInit();
            
        } catch (error) {
            authError.textContent = error.message;
        } finally {
            loginBtn.disabled = false;
            loginBtn.innerHTML = 'Continue';
        }
    });

    logoutBtn.addEventListener('click', () => {
        authToken = null;
        currentUser = null;
        localStorage.removeItem('nucleon_token');
        authOverlay.classList.add('active');
        logoutBtn.style.display = 'none';
        userNameDisplay.textContent = 'Log in';
        avatarIcon.textContent = 'A';
        documentList.innerHTML = '';
        activeDocumentId = null;
        updateActiveDocUI(null);
    });

    async function verifyAndInit() {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/me`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            
            if (!response.ok) throw new Error('Token expired');
            
            currentUser = await response.json();
            
            let name = currentUser.full_name || currentUser.email.split('@')[0];
            userNameDisplay.textContent = name;
            avatarIcon.textContent = name.charAt(0).toUpperCase();
            logoutBtn.style.display = 'block';

            authOverlay.classList.remove('active');

            await fetchDocuments();
        } catch (error) {
            console.error('Session invalid:', error);
            authToken = null;
            localStorage.removeItem('nucleon_token');
            authOverlay.classList.add('active');
        }
    }

    async function fetchDocuments() {
        if (!authToken) return;
        
        documentList.innerHTML = '';
        
        try {
            const response = await fetch(`${API_BASE_URL}/documents/`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            
            if (!response.ok) throw new Error('Failed to fetch documents');
            
            documents = await response.json();
            renderDocuments();
        } catch (error) {
            console.error('Doc fetch error:', error);
            addChatMessage('system', 'Failed to retrieve documents.', true);
        }
    }

    function renderDocuments() {
        documentList.innerHTML = '';
        
        if (documents.length === 0) {
            const li = document.createElement('li');
            li.style.fontSize = '12px';
            li.style.color = 'var(--text-secondary)';
            li.style.padding = '10px';
            li.textContent = 'No documents yet.';
            documentList.appendChild(li);
            return;
        }

        documents.forEach(doc => {
            const li = document.createElement('li');
            li.className = `doc-item ${activeDocumentId === doc.id ? 'active' : ''}`;
            
            li.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${doc.name}</span>
            `;
            
            li.addEventListener('click', () => {
                setActiveDocument(doc);
            });
            
            documentList.appendChild(li);
        });
    }

    function setActiveDocument(doc) {
        activeDocumentId = doc.id;
        updateActiveDocUI(doc);
        renderDocuments(); 
    }

    function updateActiveDocUI(doc) {
        if (doc) {
            emptyState.style.display = 'none';
            chatInput.disabled = false;
            sendBtn.disabled = false;
            quickActions.style.display = 'flex';
            chatInput.focus();
        } else {
            emptyState.style.display = 'block';
            chatInput.disabled = true;
            sendBtn.disabled = true;
            quickActions.style.display = 'none';
        }
    }

    dropZone.addEventListener('click', () => fileInput.click());
    
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            uploadDocument(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length) {
            uploadDocument(fileInput.files[0]);
        }
    });

    async function uploadDocument(file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('sensitivity', 'internal'); 
        
        uploadProgress.style.display = 'block';
        uploadProgress.className = 'skeleton';
        uploadProgress.style.width = '100%';
        
        try {
            const response = await fetch(`${API_BASE_URL}/documents/`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${authToken}` },
                body: formData
            });
            
            
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || 'Upload failed');
            }
            
            const newDoc = await response.json();

            documents.push(newDoc);
            setActiveDocument(newDoc);
            
            uploadProgress.style.display = 'none';
            
            if(chatFeed.children.length <= 1) {
                addChatMessage('system', `Loaded context: **${newDoc.name}**. How can I help you?`);
            }
            
        } catch (error) {
            console.error('Upload error:', error);
            uploadProgress.style.display = 'none';
            addChatMessage('system', `Failed to upload: ${error.message}`, true);
        }
    }

    document.querySelectorAll('.chip').forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            let promptText = "";
            switch(action) {
                case 'summarize': promptText = "Summarize the key points of this document."; break;
                case 'extract': promptText = "Extract the key entities and concepts."; break;
                case 'analyze': promptText = "Perform a deep structural analysis."; break;
                case 'translate': promptText = "Translate the main points."; break;
            }
            if(promptText) {
                chatInput.value = promptText;
                chatForm.dispatchEvent(new Event('submit'));
            }
        });
    });

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text || !activeDocumentId) return;
        
        chatInput.value = '';
        chatInput.style.height = 'auto';
        sendAIPrompt(text, 'answer');
    });

    async function sleep(ms) {
        return new Promise(r => setTimeout(r, ms));
    }

    function updatePerimeter(id, state) {
        const dot = document.getElementById(`dot-p${id}`);
        if(dot) dot.className = `dot ${state}`;
    }
    
    function resetPerimeters() {
        [1,2,3,4].forEach(i => updatePerimeter(i, ''));
    }

    let pendingModalResolve = null;

    window.resolveModal = function(isAuthorized) {
        approvalModal.classList.remove('active');
        if(pendingModalResolve) {
            pendingModalResolve(isAuthorized);
            pendingModalResolve = null;
        }
    }

    async function sendAIPrompt(promptText, operationType) {
        
        addChatMessage('user', promptText);

        chatInput.disabled = true;
        sendBtn.disabled = true;
        
        resetPerimeters();
        securityList.classList.add('expanded');
        
        const loaderId = addSkeletonLoader();

        updatePerimeter(1, 'loading');
        await sleep(400); 
        updatePerimeter(1, 'checked');
        updatePerimeter(2, 'loading');
        await sleep(300);
        updatePerimeter(2, 'checked');
        updatePerimeter(3, 'loading');

        try {
            const response = await fetch(`${API_BASE_URL}/ai/prompt`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    document_id: activeDocumentId,
                    operation_type: operationType,
                    prompt: promptText,
                    parameters: {}
                })
            });
            
            if (response.status === 403) {
                const err = await response.json();
                updatePerimeter(3, 'blocked');
                replaceSkeleton(loaderId, `Access denied by policy: ${err.detail || 'Insufficient permissions.'}`, true);
                return;
            }
            
            const result = await response.json();
            
            if (response.status === 200 || response.status === 201) {

                if (result.status === "pending_approval") {
                    updatePerimeter(3, 'blocked');
                    approvalModal.classList.add('active');
                    
                    const isAuthorized = await new Promise(resolve => {
                        pendingModalResolve = resolve;
                    });

                    if(isAuthorized) {
                        updatePerimeter(3, 'checked');
                        updatePerimeter(4, 'loading');
                        await sleep(400);
                        updatePerimeter(4, 'checked');
                        replaceSkeleton(loaderId, "Authorized override applied. Operation passed.");
                    } else {
                        updatePerimeter(3, 'error');
                        replaceSkeleton(loaderId, "Request locally aborted.", true);
                    }
                    
                } else if (result.response) {
                    updatePerimeter(3, 'checked');
                    updatePerimeter(4, 'loading');
                    await sleep(400);
                    updatePerimeter(4, 'checked');
                    
                    replaceSkeleton(loaderId, result.response);

                } else {
                    updatePerimeter(4, 'error');
                    replaceSkeleton(loaderId, "No final response data formed.", true);
                }
            } else {
                 updatePerimeter(3, 'error');
                 replaceSkeleton(loaderId, `Execution failed: ${result.detail || 'Internal state issue.'}`, true);
            }
            
        } catch (error) {
            console.error('AI Error:', error);
            updatePerimeter(3, 'error');
            replaceSkeleton(loaderId, `Network exception: ${error.message}`, true);
        } finally {
            chatInput.disabled = false;
            sendBtn.disabled = false;
            chatInput.focus();
            
            setTimeout(() => {
                resetPerimeters();
                securityList.classList.remove('expanded');
            }, 3000);
        }
    }

    function addSkeletonLoader() {
        const id = 'loader-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.className = `msg msg-system`;
        msgDiv.id = id;
        
        msgDiv.innerHTML = `
            <div class="msg-avatar">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a10 10 0 1 0 10 10H12V2z"></path></svg>
            </div>
            <div class="msg-bubble" style="width: 100%; min-width: 300px;">
                <div class="skeleton"></div>
                <div class="skeleton"></div>
                <div class="skeleton"></div>
            </div>
        `;
        
        chatFeed.appendChild(msgDiv);
        chatFeed.scrollTop = chatFeed.scrollHeight;
        return id;
    }

    function replaceSkeleton(id, text, isError = false) {
        const loader = document.getElementById(id);
        if(!loader) return;
        
        let parsed = text
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/`([^`]+)`/g, '<code>$1</code>');
                
        parsed = parsed.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
        if(!parsed.startsWith('<p>')) parsed = `<p>${parsed}</p>`;
        
        loader.innerHTML = `
            <div class="msg-avatar">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="${isError ? 'var(--error)' : 'currentColor'}" stroke-width="2"><path d="M12 2a10 10 0 1 0 10 10H12V2z"></path></svg>
            </div>
            <div class="msg-bubble" ${isError ? 'style="border-color: var(--error);"' : ''}>
                ${parsed}
            </div>
        `;
        chatFeed.scrollTop = chatFeed.scrollHeight;
    }

    function addChatMessage(role, text, isHtml = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `msg msg-${role}`;
        
        let avatarSvg = role === 'user' 
            ? `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`
            : `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a10 10 0 1 0 10 10H12V2z"></path></svg>`;
            
        let contentHtml = text;
        if (role === 'system' || isHtml) {
            contentHtml = text
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/`([^`]+)`/g, '<code>$1</code>');
            contentHtml = contentHtml.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
            if(!contentHtml.startsWith('<p>')) contentHtml = `<p>${contentHtml}</p>`;
        }
        
        msgDiv.innerHTML = `
            <div class="msg-avatar">${avatarSvg}</div>
            <div class="msg-bubble">
                ${contentHtml}
            </div>
        `;
        
        chatFeed.appendChild(msgDiv);
        chatFeed.scrollTop = chatFeed.scrollHeight;
    }

});
