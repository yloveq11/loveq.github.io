function setupEventListeners() {
    try {
        initCoreListeners();
        initModalListeners();
        initChatActionListeners();
        initHeaderAndSettingsListeners();
        initDataManagementListeners();
        initNewFeatureListeners();
        initMoodListeners();
        initDecisionModule(); 
        initAnniversaryModule(); 
        initThemeEditor(); 
        initThemeSchemes();
        initStickerUploadListeners();
        initComboMenu();
        enforceNoEditOnVoice();
        
    } catch (e) {
        console.error("事件绑定过程中发生错误:", e);
    }
}

// ═══════════════════════════════════════════════════════════════
// 强制清理：语音消息里不允许有"编辑消息"铅笔
// ═══════════════════════════════════════════════════════════════
function enforceNoEditOnVoice() {
    function stripEditBtn(wrapper) {
        if (!wrapper || !wrapper.querySelector) return;
        if (!wrapper.querySelector('.voice-bubble')) return;
        wrapper.querySelectorAll('.meta-action-btn.edit-btn').forEach(b => b.remove());
    }

    function sweep(root) {
        const scope = root && root.querySelectorAll ? root : document;
        scope.querySelectorAll('.message-wrapper').forEach(stripEditBtn);
    }

    // 首次执行（DOM 可能还没渲染好，延迟一下）
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(sweep, 300));
    } else {
        setTimeout(sweep, 300);
    }

    // 持续监听：新出现的语音消息也自动清理
    if (typeof MutationObserver !== 'undefined') {
        const observer = new MutationObserver((mutations) => {
            let hasNew = false;
            for (const m of mutations) {
                if (m.type === 'childList' && m.addedNodes && m.addedNodes.length) {
                    for (const n of m.addedNodes) {
                        if (n.nodeType !== 1) continue;
                        if (n.classList && n.classList.contains('message-wrapper')) { hasNew = true; break; }
                        if (n.querySelector && n.querySelector('.message-wrapper')) { hasNew = true; break; }
                    }
                }
                if (hasNew) break;
            }
            if (hasNew) requestAnimationFrame(() => sweep());
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    // 兜底：每 1.5 秒扫一次（防止某些场景 MutationObserver 漏掉）
    setInterval(sweep, 1500);

    console.log('✅ 语音消息铅笔清理器已启动');
}

function initChatActionListeners() {
            const chat = DOMElements.chatContainer;
            const entrySelector = '.message-wrapper, .has-chat-entry-actions';
            chat.addEventListener('click', (e) => {
                const entry = e.target.closest(entrySelector);

                if (isBatchFavoriteMode) {
                    const wrapper = e.target.closest('.message-wrapper');
                    if (wrapper && !e.target.closest('.message-meta-actions')) {
                        const messageId = Number(wrapper.dataset.id);
                        const index = selectedMessages.indexOf(messageId);

                        if (index > -1) {
                            selectedMessages.splice(index, 1);
                            wrapper.classList.remove('selected');
                        } else {
                            selectedMessages.push(messageId);
                            wrapper.classList.add('selected');
                        }

                        const confirmBtn = document.getElementById('confirm-batch-favorite');
                        if (confirmBtn) {
                            confirmBtn.textContent = `确认收藏 (${selectedMessages.length})`;
                        }
                        return;
                    }
                }

                const favoriteBtn = e.target.closest('.favorite-action-btn'); 
                if (favoriteBtn) {
                    const wrapper = e.target.closest('.message-wrapper');
                    const messageId = Number(wrapper.dataset.id);
                    const message = messages.find(m => m.id === messageId);
                    
                    if (message) {
                        message.favorited = !message.favorited;
                        
                        showNotification(message.favorited ? '已收藏': '已取消收藏', 'success', 1500);
                        playSound('favorite');
                        
                        throttledSaveData();
                        
                        renderMessages(true);
                    }
                    return;
                }

                const target = e.target.closest('.meta-action-btn');
                if (!target || !entry) return;
                target.closest('.message-meta-actions')?.classList.remove('active');
                const messageId = entry.dataset.id;
                const message = messages.find(m => String(m.id) === messageId);
                if (!message) return;

if (target.classList.contains('delete-btn')) {
    if (confirm('确定要删除这条消息吗？')) {
        const index = messages.indexOf(message);
        if (index > -1) {
            const savedScrollTop = DOMElements.chatContainer.scrollTop;
            messages.splice(index, 1); 
            throttledSaveData(); 
            renderMessages(true);
            requestAnimationFrame(() => {
                DOMElements.chatContainer.scrollTop = savedScrollTop;
            });
            showNotification('消息已删除', 'success');
        }
    }
    return;
}
                if (target.classList.contains('reply-btn')) {
                    currentReplyTo = {
                        id: message.id,
                        sender: message.sender,
                        text: message.text
                    };
                    updateReplyPreview();
                    DOMElements.messageInput.focus();
                    const targetMessageElement = DOMElements.chatContainer.querySelector(`[data-id="${message.id}"]`);
                    if (targetMessageElement) targetMessageElement.scrollIntoView({
                        behavior: 'smooth', block: 'center'
                    });
                    return;
                } 
                throttledSaveData();
            });

            DOMElements.batchPreview.addEventListener('click', (e) => {
                const removeBtn = e.target.closest('.batch-preview-remove');
                if (removeBtn) {
                    const index = removeBtn.closest('.batch-preview-item').dataset.index;
                    batchMessages.splice(index, 1); updateBatchPreview();
                    return;
                }
                const editBtn = e.target.closest('.batch-preview-edit');
                if (editBtn) {
                    const item = editBtn.closest('.batch-preview-item');
                    const index = parseInt(item.dataset.index);
                    const msg = batchMessages[index];
                    if (!msg || msg.image) return;
                    const newText = prompt('编辑内容：', msg.text);
                    if (newText !== null) {
                        batchMessages[index].text = newText.trim();
                        updateBatchPreview();
                    }
                    return;
                }
                const sendBtn = e.target.closest('.batch-send-btn');
                if (sendBtn && !sendBtn.disabled) sendBatchMessages();
                if (e.target.matches('.batch-cancel-btn')) {
                    isBatchMode = false; DOMElements.batchBtn.classList.remove('active');
                    DOMElements.batchPreview.style.display = 'none';
                    const placeholder = "";
                    DOMElements.messageInput.placeholder = placeholder.length > 20 ? placeholder.substring(0, 20) + "...": placeholder;
                    batchMessages = [];
                }
            });
        }

        function initModalListeners() {
            const modals = document.querySelectorAll('.modal');
            modals.forEach(modal => {
                // 跳过这三个模态框，不自动绑定取消关闭
                if (modal.id === 'settings-modal' || modal.id === 'session-modal') {
                    return;
                }
                const cancelBtns = modal.querySelectorAll('.modal-buttons .modal-btn-secondary');
                cancelBtns.forEach(cancelBtn => {
                    if (!cancelBtn.getAttribute('onclick') && !cancelBtn.dataset.noAutoClose) {
                        cancelBtn.addEventListener('click', () => hideModal(modal));
                    }
                });
            });

            const closeChatBtn = document.getElementById('close-chat');
            if (closeChatBtn) {
                closeChatBtn.addEventListener('click', () => {
                    hideModal(DOMElements.chatModal.modal);
                });
            }

            const closeDataBtn = document.getElementById('close-data');
            if (closeDataBtn) {
                closeDataBtn.addEventListener('click', () => {
                    hideModal(DOMElements.dataModal.modal);
                });
            }

            const closeSettingsBtn = document.getElementById('cancel-settings');
            if (closeSettingsBtn && !closeSettingsBtn._bound) {
                closeSettingsBtn._bound = true;
                closeSettingsBtn.addEventListener('click', () => {
                    hideModal(DOMElements.settingsModal.modal);
                });
            }

            DOMElements.editModal.input.addEventListener('input', () => {
                DOMElements.editModal.save.disabled = !DOMElements.editModal.input.value.trim();
            });
            DOMElements.pokeModal.save.addEventListener('click', () => {
                const conversations = window.XavierConversations;
                const target = conversations?.profile(conversations.openConversationId())?.name || settings.partnerName;
                let pokeText = DOMElements.pokeModal.input.value.trim() || `${settings.myName} 拍了拍 ${target}`;
                if (typeof window._sanitizePokeTextForDisplay === 'function') {
                    pokeText = window._sanitizePokeTextForDisplay(pokeText);
                }
                const pokeSaveChecked = document.getElementById('poke-save-to-library');
                const shouldSaveToLibrary = pokeSaveChecked ? !!pokeSaveChecked.checked : false;
                sendPokeAction(pokeText);

                if (shouldSaveToLibrary) {
                    try {
                        if (!Array.isArray(customPokes)) customPokes = [];
                        const exists = customPokes.some(r => String(r) === String(pokeText));
                        if (!exists) {
                            customPokes.unshift(pokeText);
                            if (typeof throttledSaveData === 'function') throttledSaveData();
                            if (typeof renderReplyLibrary === 'function') renderReplyLibrary();
                        }
                    } catch (e) {
                        console.warn('拍一拍保存到库失败:', e);
                    }
                }
                hideModal(DOMElements.pokeModal.modal);
                DOMElements.pokeModal.input.value = '';
            });


            DOMElements.cancelCoinResult.addEventListener('click', () => {
                DOMElements.coinTossOverlay.classList.remove('visible', 'finished');
                lastCoinResult = null;
            });


            DOMElements.sendCoinResult.addEventListener('click', () => {
                if (lastCoinResult) {
                    sendMessage(`🎲 抛硬币结果：${lastCoinResult}`, 'normal');
                    DOMElements.coinTossOverlay.classList.remove('visible', 'finished');
                    lastCoinResult = null;
                }
            });


            const retryBtn = document.getElementById('retry-coin-toss');

            if (retryBtn) {
                retryBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    e.preventDefault();

                    startCoinFlipAnimation();
                });
            }
        }


        function initHeaderAndSettingsListeners() {

            const openNameModal = (isPartner) => {
                const modal = DOMElements.editModal;
                showModal(modal.modal, modal.input);
                modal.title.textContent = `修改${isPartner ? (settings.partnerName || '对方'): '我'}的昵称`;
                modal.input.value = isPartner ? settings.partnerName: settings.myName;
                modal.save.disabled = !modal.input.value.trim();
                modal.save.onclick = () => {
                    const newName = modal.input.value.trim();
                    if (newName) {
                        isPartner ? settings.partnerName = newName: settings.myName = newName;
                        throttledSaveData();
                        updateUI();
                        renderMessages(true);
                        showNotification('昵称已更新', 'success');
                    }
                    hideModal(modal.modal);
                };
            };

            document.querySelectorAll('#cs-panel-names [data-rename]').forEach(button => {
                button.addEventListener('click', () => openNameModal(button.dataset.rename === 'partner'));
            });
            DOMElements.editModal.cancel.addEventListener('click', () => hideModal(DOMElements.editModal.modal));
            DOMElements.editModal.input.addEventListener('keydown', event => {
                if (event.key === 'Enter' && !event.isComposing && !DOMElements.editModal.save.disabled) {
                    event.preventDefault();
                    DOMElements.editModal.save.click();
                }
            });

            const openAvatarModal = (isPartner) => {
                const modal = DOMElements.avatarModal;

                modal.modal.querySelector('.modal-content').innerHTML = `
            <div class="modal-title"><i class="fas fa-portrait"></i><span>上传${isPartner ? '对方': '我'}的头像</span></div>
            <div style="margin-bottom: 16px;">
            <div style="display: flex; gap: 10px; margin-bottom: 10px;">
            <button class="modal-btn modal-btn-secondary" id="upload-file-btn" style="flex: 1;">选择文件</button>
            <button class="modal-btn modal-btn-secondary" id="paste-url-btn" style="flex: 1;">粘贴URL</button>
            </div>
            <input type="file" class="modal-input" id="avatar-file-input" accept="image/*" style="display: none;">
            <input type="text" class="modal-input" id="avatar-url-input" placeholder="输入图片URL地址" style="display: none;">
            <div id="avatar-preview" style="text-align: center; margin-top: 10px; display: none;">
            <img id="preview-image" style="max-width: 100px; max-height: 100px; border-radius: 50%; border: 2px solid var(--border-color);">
            </div>
            </div>
            <div class="modal-buttons">
            <button class="modal-btn modal-btn-secondary" id="cancel-avatar">取消</button>
            <button class="modal-btn modal-btn-primary" id="save-avatar" disabled>保存</button>
            </div>
            `;

                showModal(modal.modal);

                const fileInput = document.getElementById('avatar-file-input');
                const urlInput = document.getElementById('avatar-url-input');
                const uploadBtn = document.getElementById('upload-file-btn');
                const pasteUrlBtn = document.getElementById('paste-url-btn');
                const previewDiv = document.getElementById('avatar-preview');
                const previewImg = document.getElementById('preview-image');
                const saveBtn = document.getElementById('save-avatar');
                const cancelBtn = document.getElementById('cancel-avatar');

                let currentAvatarData = null;


                uploadBtn.addEventListener('click', () => {
                    fileInput.click();
                    urlInput.style.display = 'none';
                    uploadBtn.classList.add('active');
                    pasteUrlBtn.classList.remove('active');
                });


                pasteUrlBtn.addEventListener('click', () => {
                    urlInput.style.display = 'block';
                    fileInput.style.display = 'none';
                    pasteUrlBtn.classList.add('active');
                    uploadBtn.classList.remove('active');
                    urlInput.focus();
                });

fileInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        if (file.size > MAX_AVATAR_SIZE) {
            showNotification('头像图片不能超过2MB', 'error');
            return;
        }

        showNotification('正在裁剪处理...', 'info', 1000);
        
        cropImageToSquare(file, 300).then(base64Data => {
            currentAvatarData = base64Data;
            previewImg.src = currentAvatarData;
            previewDiv.style.display = 'block';
            saveBtn.disabled = false;
        }).catch(err => {
            console.error(err);
            showNotification('图片处理失败', 'error');
        });
    }
});


                urlInput.addEventListener('input',
                    function() {
                        const url = urlInput.value.trim();
                        if (url) {

                            if (/^(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp))$/i.test(url)) {
                                previewImg.src = url;
                                previewDiv.style.display = 'block';
                                currentAvatarData = url;
                                saveBtn.disabled = false;


                                const img = new Image();
                                img.onload = function() {

                                    previewImg.src = url;
                                };
                                img.onerror = function() {
                                    showNotification('图片URL无效或无法访问', 'error');
                                    saveBtn.disabled = true;
                                };
                                img.src = url;
                            } else {
                                saveBtn.disabled = true;
                            }
                        } else {
                            saveBtn.disabled = true;
                            previewDiv.style.display = 'none';
                        }
                    });


                saveBtn.addEventListener('click',
                    () => {
                        if (currentAvatarData) {
                            updateAvatar(isPartner ? DOMElements.partner.avatar: DOMElements.me.avatar, currentAvatarData);
                            renderMessages(true);
                            window.HomeShell?.refresh();
                            throttledSaveData();
                            showNotification('头像已更新', 'success');
                            hideModal(modal.modal);
                        }
                    });


                cancelBtn.addEventListener('click',
                    () => {
                        hideModal(modal.modal);
                    });
            };

            DOMElements.partner.name.addEventListener('click', () => openNameModal(true));
            DOMElements.me.name.addEventListener('click', () => openNameModal(false));
            DOMElements.partner.avatar.addEventListener('click', () => openAvatarModal(true));
            DOMElements.me.avatar.addEventListener('click', () => openAvatarModal(false));

            DOMElements.me.statusContainer.addEventListener('click', () => {
                const statusTextElement = DOMElements.me.statusText; const statusContainer = DOMElements.me.statusContainer;
                if (statusContainer.querySelector('input')) return;
                const input = document.createElement('input'); input.type = 'text'; input.id = 'my-status-input'; input.value = statusTextElement.textContent;
                const saveStatus = () => {
                    const newStatus = input.value.trim();
                    if (newStatus) {
                        settings.myStatus = newStatus; showNotification('状态已更新', 'success');
                    } else {
                        settings.myStatus = "在线";
                    }
                    statusTextElement.textContent = settings.myStatus;
                    statusContainer.innerHTML = '';
                    statusContainer.appendChild(statusTextElement);
                    throttledSaveData();
                };
                input.addEventListener('blur', saveStatus);
                input.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') input.blur();
                });
                statusContainer.innerHTML = ''; statusContainer.appendChild(input); input.focus();
            });

            DOMElements.themeToggle.addEventListener('click', () => {
                settings.isDarkMode = !settings.isDarkMode; throttledSaveData(); updateUI(); showNotification(`已切换到${settings.isDarkMode ? '夜': '昼'}模式`,
                    'success');
            });
            DOMElements.settingsModal.settingsBtn.addEventListener('click', () => {
                showModal(DOMElements.settingsModal.modal);
            });


window.setReadReceiptStyle = function(style) {
    settings.readReceiptStyle = style;
    throttledSaveData();
    const iconBtn = document.getElementById('rr-style-icon');
    const textBtn = document.getElementById('rr-style-text');
    if (iconBtn) { iconBtn.className = style === 'icon' ? 'modal-btn modal-btn-primary' : 'modal-btn modal-btn-secondary'; iconBtn.style.cssText = 'padding:5px 12px;font-size:12px;'; }
    if (textBtn) { textBtn.className = style === 'text' ? 'modal-btn modal-btn-primary' : 'modal-btn modal-btn-secondary'; textBtn.style.cssText = 'padding:5px 12px;font-size:12px;'; }
    renderMessages();
    showNotification('已读回执样式已更新', 'success');
};

const _chatSettingsEl = document.getElementById('chat-settings');
if (_chatSettingsEl) _chatSettingsEl.addEventListener('click', () => {
    hideModal(DOMElements.settingsModal.modal);

const _miEl = document.querySelector('#music-invite-toggle');
if (_miEl) _miEl.classList.toggle('active', settings.musicInviteEnabled !== false);
const anytimeToggle = document.getElementById('anytime-invite-toggle');
if (anytimeToggle) {
    const on = settings.anytimeInvitesEnabled === true;
    anytimeToggle.classList.toggle('active', on);
    anytimeToggle.setAttribute('aria-checked', String(on));
    window.AnytimeInvites?.settingChanged();
}
window.__syncInviteTimingSettings?.();

    
    const toggleSyncMap = {
        '#reply-toggle': { prop: 'replyEnabled', name: '引用回复' },
        '#sound-toggle': { prop: 'soundEnabled', name: '音效' },
        '#read-receipts-toggle': { prop: 'readReceiptsEnabled', name: '已读回执' },
        '#typing-indicator-toggle': { prop: 'typingIndicatorEnabled', name: '正在输入' },
        '#chat-block-toggle': { prop: 'chatBlockEnabled', name: '拉黑功能' },
        '#read-no-reply-toggle': { prop: 'allowReadNoReply', name: '已读不回' },
        '#emoji-mix-toggle': { prop: 'emojiMixEnabled', name: '表情消息' },
        '#chat-reactions-toggle': { prop: 'chatReactionsEnabled', name: '贴表情' }
    };
    for (const [selector, { prop }] of Object.entries(toggleSyncMap)) {
        const el = document.querySelector(selector);
        const val = ['emojiMixEnabled', 'chatReactionsEnabled'].includes(prop) ? settings[prop] !== false : !!settings[prop];
        if (el) el.classList.toggle('active', val);
        if (el?.getAttribute('role') === 'switch') el.setAttribute('aria-checked', String(val));
    }
    const svSlider = document.getElementById('sound-volume-slider');
    const svVal = document.getElementById('sound-volume-value');
    if (svSlider) { svSlider.value = Math.round((settings.soundVolume ?? 0.15) * 100); if (svVal) svVal.textContent = svSlider.value + '%'; }
    const legacyCustom = (settings.customSoundUrl || '').trim();

    const setSelect = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || 'tone_low';
    };
    const setInput = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || '';
    };
    // 音频自定义值显示：base64 数据只显示友好文字
    const setSoundUrlInput = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (val && val.startsWith('data:audio')) {
            el.value = '[本地文件（已上传）]';
        } else {
            el.value = val || '';
        }
    };

    setSoundUrlInput('custom-sound-url-input', legacyCustom);

    setSelect('sound-my-send-preset', settings.mySendSoundPreset || 'tone_low');
    setSoundUrlInput('sound-my-send-custom-url', (settings.mySendCustomSoundUrl || '').trim() || legacyCustom);

    setSelect('sound-partner-message-preset', settings.partnerMessageSoundPreset || 'tone_low');
    setSoundUrlInput('sound-partner-message-custom-url', (settings.partnerMessageCustomSoundUrl || '').trim() || legacyCustom);

    setSelect('sound-my-poke-preset', settings.myPokeSoundPreset || 'tone_low');
    setSoundUrlInput('sound-my-poke-custom-url', (settings.myPokeCustomSoundUrl || '').trim() || legacyCustom);

    setSelect('sound-partner-poke-preset', settings.partnerPokeSoundPreset || 'tone_low');
    setSoundUrlInput('sound-partner-poke-custom-url', (settings.partnerPokeCustomSoundUrl || '').trim() || legacyCustom);
    document.querySelectorAll('.time-fmt-opt').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.fmt === (settings.timeFormat || 'HH:mm'));
    });
    const autoToggle = document.getElementById('auto-send-toggle');
    if (autoToggle) autoToggle.classList.toggle('active', !!settings.autoSendEnabled);
    updateAutoSendUI();
    updateDelayUI();
    const immToggle = document.getElementById('immersive-toggle');
    if (immToggle) immToggle.classList.toggle('active', document.body.classList.contains('immersive-mode'));
    const rrStyle = settings.readReceiptStyle || 'icon';
    const rrIconBtn = document.getElementById('rr-style-icon');
    const rrTextBtn = document.getElementById('rr-style-text');
    if (rrIconBtn) { rrIconBtn.className = rrStyle === 'icon' ? 'modal-btn modal-btn-primary' : 'modal-btn modal-btn-secondary'; rrIconBtn.style.cssText = 'padding:5px 12px;font-size:12px;'; }
    if (rrTextBtn) { rrTextBtn.className = rrStyle === 'text' ? 'modal-btn modal-btn-primary' : 'modal-btn modal-btn-secondary'; rrTextBtn.style.cssText = 'padding:5px 12px;font-size:12px;'; }
    
    showModal(DOMElements.chatModal.modal);
    setupAvatarFrameSettings();
});
            const _advancedEl = document.getElementById('advanced-settings');
            if (_advancedEl) _advancedEl.addEventListener('click', () => {
                hideModal(DOMElements.settingsModal.modal);
                showModal(DOMElements.advancedModal.modal);
            });

            const _dataSettingsEl = document.getElementById('data-settings');
            if (_dataSettingsEl) _dataSettingsEl.addEventListener('click', () => {
                // 🔥 强制隐藏设置模态框（绕过拦截器，确保它能关掉）
                const settingsModal = DOMElements.settingsModal.modal;
                if (settingsModal) {
                    settingsModal.style.display = 'none';
                    settingsModal.classList.add('hidden');
                }
                // 打开数据管理模态框
                showModal(DOMElements.dataModal.modal);
                (async function calcDmStorage() {
                    try {
                        let total = 0, msgsSize = 0, settingsSize = 0, mediaSize = 0;
                        const keys = await localforage.keys();
                        for (const k of keys) {
                            const raw = await localforage.getItem(k);
                            const str = typeof raw === 'string' ? raw : JSON.stringify(raw);
                            const bytes = new Blob([str]).size;
                            total += bytes;
                            if (/messages|msgs/i.test(k)) msgsSize += bytes;
                            else if (/avatar|image|photo|bg|background|wallpaper/i.test(k)) mediaSize += bytes;
                            else settingsSize += bytes;
                        }
                        const fmt = b => b > 1048576 ? (b/1048576).toFixed(1)+'MB' : b > 1024 ? (b/1024).toFixed(0)+'KB' : b+'B';
                        // 数据实际存放在 IndexedDB，上限由浏览器给，不再是早期写死的 5 MB
                        let quota = 0;
                        try {
                            const est = await navigator.storage?.estimate?.();
                            quota = (est && est.quota) ? est.quota : 0;
                        } catch (e) {}
                        if (!quota) quota = 512 * 1024 * 1024;
                        const quotaText = quota >= 1073741824 ? (quota/1073741824).toFixed(1)+'GB' : Math.round(quota/1048576)+'MB';
                        const pct = Math.min(100, Math.round(total / quota * 100));
                        const barEl = document.getElementById('dm-storage-bar');
                        const totalEl = document.getElementById('dm-storage-total');
                        if (barEl) barEl.style.width = pct + '%';
                        if (totalEl) totalEl.textContent = fmt(total) + ' / ' + quotaText;
                        const msgsEl = document.getElementById('dm-stat-msgs');
                        const setEl = document.getElementById('dm-stat-settings');
                        const medEl = document.getElementById('dm-stat-media');
                        if (msgsEl) msgsEl.textContent = fmt(msgsSize);
                        if (setEl) setEl.textContent = fmt(settingsSize);
                        if (medEl) medEl.textContent = fmt(mediaSize);
                    } catch(e) {
                        const totalEl = document.getElementById('dm-storage-total');
                        if (totalEl) totalEl.textContent = '无法读取';
                    }
                })();
            });
            const exportChatBtnDm = document.getElementById('export-chat-btn');
            const importChatBtnDm = document.getElementById('import-chat-btn');
            if (exportChatBtnDm) {
                exportChatBtnDm.addEventListener('click', () => {
                    if (typeof exportChatHistory === 'function') exportChatHistory();
                    else showNotification('功能暂不可用', 'error');
                });
            }
            if (importChatBtnDm) {
                importChatBtnDm.addEventListener('click', () => {
                    const inp = document.createElement('input');
                    inp.type = 'file'; inp.accept = '.json';
                    inp.onchange = e => { if (e.target.files[0] && typeof importChatHistory === 'function') importChatHistory(e.target.files[0]); };
                    inp.click();
                });
            }


            document.querySelectorAll('.theme-color-btn').forEach(btn => {
                btn.addEventListener('click',
                    () => {
                        settings.colorTheme = btn.dataset.theme;
                        throttledSaveData();
                        updateUI();
                        showNotification(`主题颜色已切换`, 'success');
                    });
            });


            document.querySelectorAll('[data-bubble-style]').forEach(item => {
                item.addEventListener('click',
                    () => {
                        settings.bubbleStyle = item.dataset.bubbleStyle;
                        throttledSaveData();
                        updateUI();
                        showNotification(`气泡样式已切换为${getBubbleStyleName(settings.bubbleStyle)}`, 'success');
                    });
            });

            const fontUrlInput = document.getElementById('custom-font-url');
            if (fontUrlInput) fontUrlInput.value = settings.customFontUrl || '';

            async function saveFontPreference(url, fallback, successMessage) {
                if (url) showNotification('正在尝试加载字体…', 'info', 1000);
                if (!await applyCustomFont(url, fallback)) return;
                if (!url && fontUrlInput) fontUrlInput.value = '';
                renderMessages(true);
                try {
                    await saveData();
                    showNotification(successMessage, 'success');
                } catch (error) {
                    console.error('字体设置保存失败:', error);
                    showNotification('字体设置保存失败，请重试', 'error');
                }
            }

            document.getElementById('apply-font-btn')?.addEventListener('click', () => {
                const url = fontUrlInput?.value.trim() || '';
                saveFontPreference(url, DEFAULT_MESSAGE_FONT_FAMILY, url ? '字体已应用' : '已恢复默认字体');
            });
            document.getElementById('reset-font-btn')?.addEventListener('click', () => {
                saveFontPreference('', DEFAULT_MESSAGE_FONT_FAMILY, '已恢复默认字体');
            });
            document.getElementById('follow-system-font-btn')?.addEventListener('click', () => {
                saveFontPreference('', SYSTEM_MESSAGE_FONT_FAMILY, '已应用跟随系统字体');
            });

            const cssTextarea = document.getElementById('custom-bubble-css');
            const applyCssBtn = document.getElementById('apply-css-btn');
            const resetCssBtn = document.getElementById('reset-css-btn');

            if (cssTextarea) cssTextarea.value = settings.customBubbleCss || "";

            function updateCssLivePreview() {
                const previewStyle = document.getElementById('css-live-preview-style');
                if (!previewStyle) return;
                const raw = (cssTextarea ? cssTextarea.value : '') || '';
                const scoped = raw.replace(/([^{}]+)\{/g, (match, selector) => {
                    const parts = selector.split(',').map(s => `#css-live-preview ${s.trim()}`);
                    return parts.join(', ') + ' {';
                });
                previewStyle.textContent = scoped;
            }

            if (cssTextarea) {
                cssTextarea.addEventListener('input', updateCssLivePreview);
                updateCssLivePreview();
            }

            if (applyCssBtn) {
                applyCssBtn.addEventListener('click', () => {
                    const css = cssTextarea.value;
                    settings.customBubbleCss = css;
                    applyCustomBubbleCss(css);
                    throttledSaveData();
                    showNotification('自定义样式已应用', 'success');
                });
            }

            if (resetCssBtn) {
                resetCssBtn.addEventListener('click', () => {
                    cssTextarea.value = "";
                    settings.customBubbleCss = "";
                    applyCustomBubbleCss("");
                    if (document.getElementById('css-live-preview-style')) document.getElementById('css-live-preview-style').textContent = '';
                    throttledSaveData();
                    showNotification('自定义样式已清除', 'success');
                });
            }

            const globalCssTextarea = document.getElementById('custom-global-css');
            const applyGlobalCssBtn = document.getElementById('apply-global-css-btn');
            const resetGlobalCssBtn = document.getElementById('reset-global-css-btn');
            const globalCssLiveToggle = document.getElementById('global-css-live-toggle');
            const globalCssStatus = document.getElementById('global-css-status');

            if (globalCssTextarea) {
                globalCssTextarea.value = settings.customGlobalCss || '';

                globalCssTextarea.addEventListener('input', () => {
                    if (globalCssLiveToggle && globalCssLiveToggle.checked) {
                        applyGlobalThemeCss(globalCssTextarea.value);
                        if (globalCssStatus) {
                            globalCssStatus.style.display = 'block';
                            globalCssStatus.textContent = '● 实时应用中';
                            globalCssStatus.style.color = 'var(--accent-color)';
                        }
                    }
                });
            }

            if (applyGlobalCssBtn) {
                applyGlobalCssBtn.addEventListener('click', () => {
                    const css = globalCssTextarea ? globalCssTextarea.value : '';
                    settings.customGlobalCss = css;
                    applyGlobalThemeCss(css);
                    throttledSaveData();
                    showNotification('全局主题 CSS 已应用', 'success');
                    if (globalCssStatus) {
                        globalCssStatus.style.display = 'block';
                        globalCssStatus.textContent = '✓ 已应用到全局';
                        globalCssStatus.style.color = '#51cf66';
                        setTimeout(() => { if (globalCssStatus) globalCssStatus.style.display = 'none'; }, 2000);
                    }
                });
            }

            if (resetGlobalCssBtn) {
                resetGlobalCssBtn.addEventListener('click', () => {
                    if (globalCssTextarea) globalCssTextarea.value = '';
                    settings.customGlobalCss = '';
                    applyGlobalThemeCss('');
                    throttledSaveData();
                    showNotification('全局主题 CSS 已清除', 'success');
                    if (globalCssStatus) globalCssStatus.style.display = 'none';
                });
            }

            const fontSizeSlider = document.getElementById('font-size-slider');
            const fontSizeValue = document.getElementById('font-size-value');

            fontSizeSlider.value = settings.fontSize;
            fontSizeValue.textContent = `${settings.fontSize}px`;

            fontSizeSlider.addEventListener('input', (e) => {
                settings.fontSize = parseInt(e.target.value);
                document.documentElement.style.setProperty('--font-size',
                    `${settings.fontSize}px`);
                fontSizeValue.textContent = `${settings.fontSize}px`;
            });

            fontSizeSlider.addEventListener('change', throttledSaveData);
            window.ChatMediaSize?.mount(() => settings, throttledSaveData);

            const avatarToggle = document.getElementById('in-chat-avatar-toggle-2');
            const avatarSizeControl = document.getElementById('in-chat-avatar-size-control-2');
            const avatarPositionControl = document.getElementById('in-chat-avatar-position-control-2');
            const avatarPreview = document.getElementById('avatar-bubble-preview');
            const avatarSizeSlider = document.getElementById('in-chat-avatar-size-slider-2');
            const avatarSizeValue = document.getElementById('in-chat-avatar-size-value-2');

            if (!settings.inChatAvatarPosition) settings.inChatAvatarPosition = 'center';


            function updateBubblePreview() {
                const receivedBubble = document.getElementById('preview-bubble-received');
                const sentBubble = document.getElementById('preview-bubble-sent');
                if (!receivedBubble || !sentBubble) return;
                const style = settings.bubbleStyle || 'standard';
                const accentRgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-color-rgb').trim() || '100,150,255';
                const styleMap = {
                    'standard':      { recv: '16px 16px 16px 4px',  sent: '16px 16px 4px 16px',  recvShadow: '0 2px 10px rgba(0,0,0,0.08)', sentShadow: `0 3px 12px rgba(${accentRgb},0.22)` },
                    'rounded':       { recv: '18px 18px 18px 6px',  sent: '18px 18px 6px 18px',  recvShadow: '0 2px 10px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04)', sentShadow: `0 3px 12px rgba(${accentRgb},0.25), 0 1px 3px rgba(${accentRgb},0.1)` },
                    'rounded-large': { recv: '24px 24px 24px 4px',  sent: '24px 24px 4px 24px',  recvShadow: '0 4px 16px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.05)', sentShadow: `0 4px 16px rgba(${accentRgb},0.28), 0 2px 4px rgba(${accentRgb},0.12)` },
                    'square':        { recv: '4px 4px 4px 0',       sent: '4px 4px 0 4px',       recvShadow: '0 3px 10px rgba(0,0,0,0.07), 0 1px 2px rgba(0,0,0,0.04)', sentShadow: `0 3px 10px rgba(${accentRgb},0.2), 0 1px 2px rgba(${accentRgb},0.08)` }
                };
                const radii = styleMap[style] || styleMap['standard'];
                receivedBubble.style.borderRadius = radii.recv;
                receivedBubble.style.boxShadow = radii.recvShadow;
                sentBubble.style.borderRadius = radii.sent;
                sentBubble.style.boxShadow = radii.sentShadow;
                const recvBg = getComputedStyle(document.documentElement).getPropertyValue('--message-received-bg').trim();
                const recvText = getComputedStyle(document.documentElement).getPropertyValue('--message-received-text').trim();
                const sentBg = getComputedStyle(document.documentElement).getPropertyValue('--message-sent-bg').trim();
                const sentText = getComputedStyle(document.documentElement).getPropertyValue('--message-sent-text').trim();
                if (recvBg) receivedBubble.style.background = recvBg;
                if (recvText) receivedBubble.style.color = recvText;
                if (sentBg) sentBubble.style.background = sentBg;
                if (sentText) sentBubble.style.color = sentText;
                receivedBubble.style.fontFamily = settings.messageFontFamily || '';
                sentBubble.style.fontFamily = settings.messageFontFamily || '';
                receivedBubble.style.fontSize = (settings.fontSize || 16) + 'px';
                sentBubble.style.fontSize = (settings.fontSize || 16) + 'px';
                const customCss = (document.getElementById('custom-bubble-css') || {}).value || '';
                let previewStyle = document.getElementById('bubble-preview-custom-style');
                if (!previewStyle) {
                    previewStyle = document.createElement('style');
                    previewStyle.id = 'bubble-preview-custom-style';
                    document.head.appendChild(previewStyle);
                }
                previewStyle.textContent = customCss;
            }

            function updateAvatarSettingsUI() {
                const enabled = settings.inChatAvatarEnabled;
                const pill = document.getElementById('avatar-toggle-pill-2');
                const knob = document.getElementById('avatar-toggle-knob-2');
                const statusText = document.getElementById('avatar-toggle-status-2');
                if (pill) pill.style.background = enabled ? 'var(--accent-color)' : 'var(--border-color)';
                if (knob) knob.style.right = enabled ? '3px' : '23px';
                if (statusText) statusText.textContent = enabled ? '已开启 — 消息旁显示头像' : '已关闭';

                if (avatarSizeControl) avatarSizeControl.style.display = enabled ? 'flex' : 'none';
                if (avatarPositionControl) avatarPositionControl.style.display = enabled ? 'block' : 'none';
                if (avatarPreview) avatarPreview.style.display = enabled ? 'block' : 'none';

                if (avatarSizeSlider) avatarSizeSlider.value = settings.inChatAvatarSize;
                if (avatarSizeValue) avatarSizeValue.textContent = `${settings.inChatAvatarSize}px`;
                document.documentElement.style.setProperty('--in-chat-avatar-size', `${settings.inChatAvatarSize}px`);

                const pos = settings.inChatAvatarPosition || 'center';
                const alignMap = { 'top': 'flex-start', 'center': 'center', 'bottom': 'flex-end', 'custom': 'flex-start' };
                document.documentElement.style.setProperty('--avatar-align', alignMap[pos] || 'center');
                document.body.dataset.avatarPos = pos;
                document.querySelectorAll('.preview-msg-row').forEach(row => {
                    row.style.alignItems = alignMap[pos] || 'flex-start';
                });
                const topBtn = document.getElementById('avatar-pos-top-2');
                const centerBtn = document.getElementById('avatar-pos-center-2');
                const bottomBtn = document.getElementById('avatar-pos-bottom-2');
                const customBtn = document.getElementById('avatar-pos-custom-2');
                [topBtn, centerBtn, bottomBtn, customBtn].forEach(btn => {
                    if (!btn) return;
                    btn.className = btn.dataset.pos === pos ? 'modal-btn modal-btn-primary' : 'modal-btn modal-btn-secondary';
                    btn.style.flex = '1'; btn.style.fontSize = '12px'; btn.style.padding = '7px 0';
                });

                const customOffsetCtrl = document.getElementById('avatar-custom-offset-control');
                if (customOffsetCtrl) customOffsetCtrl.style.display = pos === 'custom' ? 'block' : 'none';
                if (pos === 'custom') {
                    const offset = settings.inChatAvatarCustomOffset || 0;
                    document.documentElement.style.setProperty('--avatar-custom-offset', offset + 'px');
                    const sl = document.getElementById('avatar-custom-offset-slider');
                    const vl = document.getElementById('avatar-custom-offset-value');
                    if (sl) sl.value = offset;
                    if (vl) vl.textContent = offset + 'px';
                    const previewPartner = document.getElementById('preview-partner-avatar');
                    if (previewPartner) previewPartner.style.marginTop = offset + 'px';
                    const previewMy = document.getElementById('preview-my-avatar');
                    if (previewMy) previewMy.style.marginTop = offset + 'px';
                } else {
                    document.documentElement.style.removeProperty('--avatar-custom-offset');
                    const previewPartner = document.getElementById('preview-partner-avatar');
                    if (previewPartner) previewPartner.style.marginTop = '';
                    const previewMy = document.getElementById('preview-my-avatar');
                    if (previewMy) previewMy.style.marginTop = '';
                }

                const alwaysPill = document.getElementById('always-avatar-pill');
                const alwaysKnob = document.getElementById('always-avatar-knob');
                const alwaysStatus = document.getElementById('always-avatar-status');
                const alwaysOn = !!settings.alwaysShowAvatar;
                if (alwaysPill) alwaysPill.style.background = alwaysOn ? 'var(--accent-color)' : 'var(--border-color)';
                if (alwaysKnob) alwaysKnob.style.right = alwaysOn ? '3px' : '23px';
                if (alwaysStatus) alwaysStatus.textContent = alwaysOn ? '已开启 — 每条消息都显示头像' : '已关闭 — 仅首条消息显示';
                document.body.classList.toggle('always-show-avatar', alwaysOn);

                const namePill = document.getElementById('partner-name-chat-pill');
                const nameKnob = document.getElementById('partner-name-chat-knob');
                const nameStatus = document.getElementById('partner-name-chat-status');
                const nameOn = !!settings.showPartnerNameInChat;
                if (namePill) namePill.style.background = nameOn ? 'var(--accent-color)' : 'var(--border-color)';
                if (nameKnob) nameKnob.style.right = nameOn ? '3px' : '23px';
                if (nameStatus) nameStatus.textContent = nameOn ? '已开启 — 消息旁显示对方名字' : '已关闭';
                showPartnerNameInChat = nameOn;
                document.body.classList.toggle('show-partner-name', nameOn);

                updateAvatarPreview();
            }
            updateAvatarSettingsUI();

            if (avatarToggle) {
                avatarToggle.addEventListener('click', () => {
                    settings.inChatAvatarEnabled = !settings.inChatAvatarEnabled;
                    updateAvatarSettingsUI();
                    renderMessages(true);
                    throttledSaveData();
                });
            }

            if (avatarSizeSlider) {
                avatarSizeSlider.addEventListener('input', (e) => {
                    settings.inChatAvatarSize = parseInt(e.target.value, 10);
                    updateAvatarSettingsUI();
                    renderMessages(true); 
                });
                avatarSizeSlider.addEventListener('change', throttledSaveData);
            }

            ['avatar-pos-top-2','avatar-pos-center-2','avatar-pos-bottom-2','avatar-pos-custom-2'].forEach(btnId => {
                const btn = document.getElementById(btnId);
                if (btn) {
                    btn.addEventListener('click', () => {
                        settings.inChatAvatarPosition = btn.dataset.pos;
                        updateAvatarSettingsUI();
                        renderMessages(true);
                        throttledSaveData();
                    });
                }
            });

            const customOffsetSlider = document.getElementById('avatar-custom-offset-slider');
            const customOffsetValue = document.getElementById('avatar-custom-offset-value');
            if (customOffsetSlider) {
                customOffsetSlider.value = settings.inChatAvatarCustomOffset || 0;
                if (customOffsetValue) customOffsetValue.textContent = (settings.inChatAvatarCustomOffset || 0) + 'px';
                customOffsetSlider.addEventListener('input', () => {
                    const val = parseInt(customOffsetSlider.value, 10);
                    settings.inChatAvatarCustomOffset = val;
                    if (customOffsetValue) customOffsetValue.textContent = val + 'px';
                    document.documentElement.style.setProperty('--avatar-custom-offset', val + 'px');
                    document.querySelectorAll('.preview-msg-row').forEach(row => {
                        row.style.alignItems = 'flex-start';
                    });
                    const previewPartner = document.getElementById('preview-partner-avatar');
                    if (previewPartner) previewPartner.style.marginTop = val + 'px';
                    const previewMy = document.getElementById('preview-my-avatar');
                    if (previewMy) previewMy.style.marginTop = val + 'px';
                    renderMessages(true);
                });
                customOffsetSlider.addEventListener('change', throttledSaveData);
            }

            const alwaysAvatarToggle = document.getElementById('always-avatar-toggle');
            if (alwaysAvatarToggle) {
                alwaysAvatarToggle.addEventListener('click', () => {
                    settings.alwaysShowAvatar = !settings.alwaysShowAvatar;
                    updateAvatarSettingsUI();
                    renderMessages(true);
                    throttledSaveData();
                });
            }

            const partnerNameChatToggle = document.getElementById('partner-name-chat-toggle');
            if (partnerNameChatToggle) {
                partnerNameChatToggle.addEventListener('click', () => {
                    settings.showPartnerNameInChat = !settings.showPartnerNameInChat;
                    updateAvatarSettingsUI();
                    throttledSaveData();
                });
            }

            function updateAvatarPreview(shape, cornerRadius) {
                const previewPartner = document.getElementById('preview-partner-avatar');
                const previewMy = document.getElementById('preview-my-avatar');
                if (!previewPartner || !previewMy) return;
                const sz = `${settings.inChatAvatarSize || 36}px`;
                previewPartner.style.width = sz;
                previewPartner.style.height = sz;
                previewMy.style.width = sz;
                previewMy.style.height = sz;
                const partnerImg = DOMElements.partner && DOMElements.partner.avatar ? DOMElements.partner.avatar.querySelector('img') : null;
                const myImg = DOMElements.me && DOMElements.me.avatar ? DOMElements.me.avatar.querySelector('img') : null;
                const currentShape = shape || settings.myAvatarShape || 'circle';
                
                function applyToPreviewEl(el, img, shp, cr) {
                    if (img && img.src) {
                        el.innerHTML = `<img src="${img.src}" style="width:100%;height:100%;object-fit:cover;">`;
                    }
                    if (shp === 'circle') {
                        el.style.borderRadius = '50%';
                    } else if (shp === 'square') {
                        el.style.borderRadius = (cr || 8) + 'px';
                    }
                }
                const cr = cornerRadius !== undefined ? cornerRadius : parseInt(getComputedStyle(document.documentElement).getPropertyValue('--avatar-corner-radius') || '8') || 8;
                applyToPreviewEl(previewPartner, partnerImg, currentShape, cr);
                applyToPreviewEl(previewMy, myImg, currentShape, cr);
                if (typeof updateBubblePreview === 'function') updateBubblePreview();
            }

            function updateAvatarShapeBtns() {
                const shape = settings.myAvatarShape || 'circle';
                document.querySelectorAll('.avatar-shape-btn-2').forEach(b => {
                    b.classList.toggle('modal-btn-primary', b.dataset.shape === shape);
                    b.classList.toggle('modal-btn-secondary', b.dataset.shape !== shape);
                });
                const radiusCtrl = document.getElementById('avatar-corner-radius-control-2');
                if (radiusCtrl) radiusCtrl.style.display = shape === 'square' ? '' : 'none';
                updateAvatarPreview(shape);
            }
            document.querySelectorAll('.avatar-shape-btn-2').forEach(btn => {
                btn.addEventListener('click', () => {
                    const shape = btn.dataset.shape;
                    settings.myAvatarShape = shape;
                    settings.partnerAvatarShape = shape;
                    applyAvatarShapeToDOM && applyAvatarShapeToDOM('my', shape);
                    applyAvatarShapeToDOM && applyAvatarShapeToDOM('partner', shape);
                    updateAvatarShapeBtns();
                    updateAvatarPreview(shape);
                    renderMessages(true);
                    throttledSaveData();
                            if (window.moments && typeof window.moments.reloadAvatarSettings === 'function') {
                                window.moments.reloadAvatarSettings();
                            }
                        });
                    });
            const cornerSlider = document.getElementById('avatar-corner-radius-slider-2');
            const cornerVal = document.getElementById('avatar-corner-radius-value-2');
            if (cornerSlider) {
                cornerSlider.value = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--avatar-corner-radius') || '8') || 8;
                if (cornerVal) cornerVal.textContent = cornerSlider.value + 'px';
                cornerSlider.addEventListener('input', () => {
                    const r = cornerSlider.value;
                    if (cornerVal) cornerVal.textContent = r + 'px';
                    document.documentElement.style.setProperty('--avatar-corner-radius', r + 'px');
                    settings.avatarCornerRadius = r;   // ← 提前写进 settings，朋友圈能立刻读到
                    updateAvatarPreview(settings.myAvatarShape || 'circle', parseInt(r));
                    renderMessages(true);
                });
                cornerSlider.addEventListener('change', () => {
                    settings.avatarCornerRadius = cornerSlider.value;
                    throttledSaveData();
                    if (window.moments && typeof window.moments.reloadAvatarSettings === 'function') {
                        window.moments.reloadAvatarSettings();
                    }
                });
            }
            updateAvatarShapeBtns();

            document.querySelectorAll('[data-bubble-style]').forEach(item => {
                item.addEventListener('click', () => {
                    setTimeout(updateBubblePreview, 100);
                });
            });
            
            const minDelaySlider = document.getElementById('reply-delay-min-slider');
            const minDelayValue = document.getElementById('reply-delay-min-value');
            const maxDelaySlider = document.getElementById('reply-delay-max-slider');
            const maxDelayValue = document.getElementById('reply-delay-max-value');

            window.switchCsTab = function switchCsTab(btn) {
                document.querySelectorAll('.cs-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.cs-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                const panel = document.getElementById(btn.dataset.panel);
                if (panel) panel.classList.add('active');
            };

            function updateDelayUI() {
                minDelaySlider.value = settings.replyDelayMin;
                const minSec = settings.replyDelayMin / 1000;
                minDelayValue.textContent = minSec >= 60 ? `${(minSec/60).toFixed(1)}分钟` : `${minSec.toFixed(0)}s`;
                maxDelaySlider.value = settings.replyDelayMax;
                const maxSec = settings.replyDelayMax / 1000;
                maxDelayValue.textContent = maxSec >= 60 ? `${(maxSec/60).toFixed(1)}分钟` : `${maxSec.toFixed(0)}s`;
                maxDelaySlider.min = settings.replyDelayMin; 
            }
            updateDelayUI();

            minDelaySlider.addEventListener('input', (e) => {
                settings.replyDelayMin = parseInt(e.target.value, 10);
                if (settings.replyDelayMin > settings.replyDelayMax) {
                    settings.replyDelayMax = settings.replyDelayMin;
                }
                updateDelayUI();
            });
            minDelaySlider.addEventListener('change', throttledSaveData);

            maxDelaySlider.addEventListener('input', (e) => {
                settings.replyDelayMax = parseInt(e.target.value, 10);
                 if (settings.replyDelayMax < settings.replyDelayMin) {
                    settings.replyDelayMin = settings.replyDelayMax;
                }
                updateDelayUI();
            });
            maxDelaySlider.addEventListener('change', throttledSaveData);

            // ═══ 邀请概率与问答时间 ═══
            (function initInviteTimingSettings() {
                const refreshers = [];
                const readNumber = (key, fallback) => {
                    const value = Number(settings?.[key]);
                    return Number.isFinite(value) ? value : fallback;
                };

                const musicProb = document.getElementById('music-invite-prob');
                const musicProbValue = document.getElementById('music-invite-prob-value');
                if (musicProb && musicProbValue) {
                    const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
                    const refresh = () => {
                        const value = clamp(readNumber('musicInviteProb', 8));
                        musicProb.value = String(value);
                        musicProbValue.textContent = value + '%';
                    };
                    musicProb.addEventListener('input', event => {
                        const value = clamp(event.target.value);
                        settings.musicInviteProb = value;
                        musicProbValue.textContent = value + '%';
                    });
                    musicProb.addEventListener('change', throttledSaveData);
                    refreshers.push(refresh);
                }

                const gameFrequency = document.getElementById('settings-game-invite-frequency');
                const syncFrequency = () => {
                    if (!gameFrequency) return;
                    try { gameFrequency.value = window.GameInvites?.frequency?.() || 'normal'; }
                    catch (error) { gameFrequency.value = 'normal'; }
                };
                if (gameFrequency) {
                    gameFrequency.addEventListener('change', () => {
                        try { window.GameInvites?.setFrequency(gameFrequency.value); }
                        catch (error) { syncFrequency(); }
                    });
                    window.addEventListener('game-invite-frequency-change', syncFrequency);
                }

                const bindRange = (id, valueId, key, min, max, suffix, fallback = min) => {
                    const input = document.getElementById(id);
                    const output = document.getElementById(valueId);
                    if (!input || !output) return;
                    const clamp = value => Math.max(min, Math.min(max, Number(value)));
                    const refresh = () => {
                        const value = clamp(readNumber(key, fallback));
                        input.value = String(value);
                        output.textContent = value + suffix;
                    };
                    input.addEventListener('input', event => {
                        const value = clamp(event.target.value);
                        settings[key] = value;
                        output.textContent = value + suffix;
                    });
                    input.addEventListener('change', throttledSaveData);
                    refreshers.push(refresh);
                };

                bindRange('game-invite-wait-slider', 'game-invite-wait-value', 'gameInviteWait', 1, 10, '分钟', 2);
                bindRange('survey-wait-min-slider', 'survey-wait-min-value', 'surveyWaitMin', 1, 30, '分钟', 2);
                bindRange('survey-wait-max-slider', 'survey-wait-max-value', 'surveyWaitMax', 1, 30, '分钟', 2);
                bindRange('qa-gap-min-slider', 'qa-gap-min-value', 'qaGapMin', 5, 240, '分钟', 25);
                bindRange('qa-gap-max-slider', 'qa-gap-max-value', 'qaGapMax', 5, 240, '分钟', 60);

                const pair = (minInputId, maxInputId, minKey, maxKey, suffix) => {
                    const minInput = document.getElementById(minInputId);
                    const maxInput = document.getElementById(maxInputId);
                    const minOutput = document.getElementById(minInputId.replace('-slider', '-value'));
                    const maxOutput = document.getElementById(maxInputId.replace('-slider', '-value'));
                    if (!minInput || !maxInput) return;
                    const sync = () => {
                        if (settings[minKey] > settings[maxKey]) { settings[maxKey] = settings[minKey]; maxInput.value = String(settings[maxKey]); }
                        if (settings[maxKey] < settings[minKey]) { settings[minKey] = settings[maxKey]; minInput.value = String(settings[minKey]); }
                        if (maxOutput) maxOutput.textContent = settings[maxKey] + suffix;
                        if (minOutput) minOutput.textContent = settings[minKey] + suffix;
                    };
                    minInput.addEventListener('input', sync);
                    maxInput.addEventListener('input', sync);
                };
                pair('survey-wait-min-slider', 'survey-wait-max-slider', 'surveyWaitMin', 'surveyWaitMax', '分钟');
                pair('qa-gap-min-slider', 'qa-gap-max-slider', 'qaGapMin', 'qaGapMax', '分钟');

                window.__syncInviteTimingSettings = () => {
                    refreshers.forEach(refresh => refresh());
                    syncFrequency();
                };
                window.__syncInviteTimingSettings();
                document.addEventListener('click', event => {
                    if (event.target?.closest?.('#chat-settings, #settings-btn')) window.__syncInviteTimingSettings?.();
                }, true);
                // 设置数据是在事件绑定之后才加载的，加载完成后再刷新一次控件值
                setTimeout(() => window.__syncInviteTimingSettings?.(), 1200);
                setTimeout(() => window.__syncInviteTimingSettings?.(), 3500);
            })();

            document.getElementById('anytime-invite-toggle')?.addEventListener('click', event => {
                const on = settings.anytimeInvitesEnabled !== true;
                settings.anytimeInvitesEnabled = on;
                event.currentTarget.classList.toggle('active', on);
                event.currentTarget.setAttribute('aria-checked', String(on));
                throttledSaveData();
                window.AnytimeInvites?.settingChanged();
            });

            // ═══ 一起听邀请开关 ═══
            (function initMusicInviteSetting() {
                const t = document.getElementById('music-invite-toggle');
                if (!t || t._bound) return;
                t._bound = true;
                const _init = settings.musicInviteEnabled !== false;  // 默认开启
                t.classList.toggle('active', _init);

                t.addEventListener('click', () => {
                    settings.musicInviteEnabled = !(settings.musicInviteEnabled !== false);
                    const nowOn = settings.musicInviteEnabled !== false;
                    t.classList.toggle('active', nowOn);
                    throttledSaveData();
                    showNotification(`一起听邀请已${nowOn ? '开启' : '关闭'}`, 'success');
                });
            })();

            // ═══ 语音消息设置 ═══
            (function initVoiceMessageSettings() {
                const vmToggle = document.getElementById('voice-message-toggle');
                const vmChanceRow = document.getElementById('voice-message-chance-row');
                const vcSlider = document.getElementById('voice-chance-slider');
                const vcVal = document.getElementById('voice-chance-value');

                if (vmToggle) {
                    const _initVal = settings.voiceMessageEnabled !== false;  // 默认开启
                    vmToggle.classList.toggle('active', _initVal);
                    if (vmChanceRow) vmChanceRow.style.display = _initVal ? 'block' : 'none';

                    vmToggle.addEventListener('click', () => {
                        settings.voiceMessageEnabled = !(settings.voiceMessageEnabled !== false);
                        const nowOn = settings.voiceMessageEnabled !== false;
                        vmToggle.classList.toggle('active', nowOn);
                        if (vmChanceRow) vmChanceRow.style.display = nowOn ? 'block' : 'none';
                        throttledSaveData();
                        showNotification(`语音消息已${nowOn ? '开启' : '关闭'}`, 'success');
                    });
                }

                if (vcSlider) {
                    const cur = (typeof settings.voiceMessageChance === 'number') ? settings.voiceMessageChance : 15;
                    vcSlider.value = cur;
                    if (vcVal) vcVal.textContent = cur + '%';
                    vcSlider.addEventListener('input', (e) => {
                        settings.voiceMessageChance = parseInt(e.target.value, 10);
                        if (vcVal) vcVal.textContent = vcSlider.value + '%';
                    });
                    vcSlider.addEventListener('change', throttledSaveData);
                }
            })();

            const settingToggles = {
                '#reply-toggle': {
                    prop: 'replyEnabled', name: '引用回复'
                },
                '#sound-toggle': {
                    prop: 'soundEnabled', name: '音效'
                },
                '#read-receipts-toggle': {
                    prop: 'readReceiptsEnabled', name: '已读回执'
                },
                '#typing-indicator-toggle': {
                    prop: 'typingIndicatorEnabled', name: '正在输入'},
                    '#chat-block-toggle': { prop: 'chatBlockEnabled', name: '拉黑功能' },
                    '#read-no-reply-toggle': { prop: 'allowReadNoReply', name: '已读不回' },
                    '#emoji-mix-toggle': { prop: 'emojiMixEnabled', name: '表情混入消息' },
                    '#chat-reactions-toggle': { prop: 'chatReactionsEnabled', name: '贴表情' }
};

            for (const [selector, {
                prop, name
            }] of Object.entries(settingToggles)) {
                const element = document.querySelector(selector);
                if (!element) continue;

                const _initVal = ['emojiMixEnabled', 'chatReactionsEnabled'].includes(prop) ? settings[prop] !== false : !!settings[prop];
                element.classList.toggle('active', _initVal);
                if (element.getAttribute('role') === 'switch') element.setAttribute('aria-checked', String(_initVal));

                element.addEventListener('click', () => {
                    if (['emojiMixEnabled', 'chatReactionsEnabled'].includes(prop) && settings[prop] === undefined) settings[prop] = true;
                    settings[prop] = !settings[prop];
                    throttledSaveData();
                    updateUI();
                    element.classList.toggle('active', !!settings[prop]);
                    if (prop !== 'soundEnabled') renderMessages(true);
                    showNotification(`${name}已${settings[prop] ? '开启': '关闭'}`, 'success');
                });
            }

            const soundVolSlider = document.getElementById('sound-volume-slider');
            const soundVolVal = document.getElementById('sound-volume-value');
            if (soundVolSlider) {
                soundVolSlider.value = Math.round((settings.soundVolume ?? 0.15) * 100);
                if (soundVolVal) soundVolVal.textContent = soundVolSlider.value + '%';
                soundVolSlider.addEventListener('input', (e) => {
                    settings.soundVolume = parseInt(e.target.value) / 100;
                    if (soundVolVal) soundVolVal.textContent = e.target.value + '%';
                });
                soundVolSlider.addEventListener('change', throttledSaveData);
            }

            const bindPresetSelect = (selectId, settingsKey) => {
                const el = document.getElementById(selectId);
                if (!el) return;
                el.value = settings[settingsKey] || 'tone_default';
                el.addEventListener('change', () => {
                    settings[settingsKey] = el.value || 'tone_default';
                    throttledSaveData();
                });
            };

            bindPresetSelect('sound-my-send-preset', 'mySendSoundPreset');
            bindPresetSelect('sound-partner-message-preset', 'partnerMessageSoundPreset');
            bindPresetSelect('sound-my-poke-preset', 'myPokeSoundPreset');
            bindPresetSelect('sound-partner-poke-preset', 'partnerPokeSoundPreset');

            const bindCustomUrlInput = (inputId, settingsKey) => {
                const el = document.getElementById(inputId);
                if (!el) return;
                el.addEventListener('change', () => {
                    const val = el.value.trim();
                    // 如果是本地文件占位文字，不覆盖 settings（保留 base64）
                    if (val === '[本地文件（已上传）]') return;
                    // 如果清空了，同时清除可能存在的 base64
                    settings[settingsKey] = val;
                    throttledSaveData();
                });
            };

            bindCustomUrlInput('custom-sound-url-input', 'customSoundUrl');
            document.getElementById('test-sound-btn')?.addEventListener('click', () => playSound('message'));
            bindCustomUrlInput('sound-my-send-custom-url', 'mySendCustomSoundUrl');
            bindCustomUrlInput('sound-partner-message-custom-url', 'partnerMessageCustomSoundUrl');
            bindCustomUrlInput('sound-my-poke-custom-url', 'myPokeCustomSoundUrl');
            bindCustomUrlInput('sound-partner-poke-custom-url', 'partnerPokeCustomSoundUrl');

            // 本地音频文件上传
            const bindAudioUpload = (btnId, fileInputId, urlInputId, settingsKey, presetSelectId) => {
                const btn = document.getElementById(btnId);
                const fileInput = document.getElementById(fileInputId);
                const urlInput = document.getElementById(urlInputId);
                if (!btn || !fileInput) return;
                btn.addEventListener('click', () => fileInput.click());
                fileInput.addEventListener('change', () => {
                    const file = fileInput.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        const base64 = e.target.result;
                        settings[settingsKey] = base64;
                        if (urlInput) urlInput.value = '[本地文件: ' + file.name + ']';
                        // 将 preset 切换到 custom（如果当前是 mute 则保持，否则不强制切换）
                        const sel = document.getElementById(presetSelectId);
                        if (sel && sel.value === 'mute') {
                            // 保持 mute，用户可手动切换
                        }
                        throttledSaveData();
                    };
                    reader.readAsDataURL(file);
                    fileInput.value = ''; // 允许重复选同一文件
                });
            };

            bindAudioUpload('upload-sound-my-send-btn', 'upload-sound-my-send-file', 'sound-my-send-custom-url', 'mySendCustomSoundUrl', 'sound-my-send-preset');
            bindAudioUpload('upload-sound-partner-message-btn', 'upload-sound-partner-message-file', 'sound-partner-message-custom-url', 'partnerMessageCustomSoundUrl', 'sound-partner-message-preset');
            bindAudioUpload('upload-sound-my-poke-btn', 'upload-sound-my-poke-file', 'sound-my-poke-custom-url', 'myPokeCustomSoundUrl', 'sound-my-poke-preset');
            bindAudioUpload('upload-sound-partner-poke-btn', 'upload-sound-partner-poke-file', 'sound-partner-poke-custom-url', 'partnerPokeCustomSoundUrl', 'sound-partner-poke-preset');

            const btnMySend = document.getElementById('test-sound-my-send-btn');
            if (btnMySend) btnMySend.addEventListener('click', () => playSound('my_send'));

            const btnPartnerMsg = document.getElementById('test-sound-partner-message-btn');
            if (btnPartnerMsg) btnPartnerMsg.addEventListener('click', () => playSound('partner_message'));

            const btnMyPoke = document.getElementById('test-sound-my-poke-btn');
            if (btnMyPoke) btnMyPoke.addEventListener('click', () => playSound('my_poke'));

            const btnPartnerPoke = document.getElementById('test-sound-partner-poke-btn');
            if (btnPartnerPoke) btnPartnerPoke.addEventListener('click', () => playSound('partner_poke'));

            document.querySelectorAll('.time-fmt-opt').forEach(opt => {
                opt.classList.toggle('active', opt.dataset.fmt === (settings.timeFormat || 'HH:mm'));
                opt.addEventListener('click', () => {
                    document.querySelectorAll('.time-fmt-opt').forEach(o => o.classList.remove('active'));
                    opt.classList.add('active');
                    settings.timeFormat = opt.dataset.fmt;
                    throttledSaveData();
                    renderMessages(true);
                    showNotification('时间格式已更新', 'success');
                });
            });


            const _appearanceEl = document.getElementById('appearance-settings');
            if (_appearanceEl) _appearanceEl.addEventListener('click', () => {
                hideModal(DOMElements.settingsModal.modal);
                window.hideAppearancePanel && window.hideAppearancePanel();
                renderBackgroundGallery();
                renderThemeSchemesList();
                
                const fontSizeSliderEl = document.getElementById('font-size-slider');
                const fontSizeValueEl = document.getElementById('font-size-value');
                if (fontSizeSliderEl) {
                    fontSizeSliderEl.value = settings.fontSize;
                    if (fontSizeValueEl) fontSizeValueEl.textContent = `${settings.fontSize}px`;
                }
                const fontUrlInputEl = document.getElementById('custom-font-url');
                if (fontUrlInputEl) fontUrlInputEl.value = settings.customFontUrl || '';
                const cssTextareaEl = document.getElementById('custom-bubble-css');
                if (cssTextareaEl) cssTextareaEl.value = settings.customBubbleCss || '';
                const globalCssTextareaEl = document.getElementById('custom-global-css');
                if (globalCssTextareaEl) globalCssTextareaEl.value = settings.customGlobalCss || '';
                
                document.querySelectorAll('[data-bubble-style]').forEach(item => {
                    item.classList.toggle('active', item.dataset.bubbleStyle === settings.bubbleStyle);
                });
                
                document.querySelectorAll('.theme-color-btn').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.theme === settings.colorTheme);
                });
                
                showModal(DOMElements.appearanceModal.modal);
                setTimeout(() => { 
                    updateAvatarSettingsUI && updateAvatarSettingsUI(); 
                    setupAppearancePanelFrameSettings && setupAppearancePanelFrameSettings();
                }, 100);
            });
            DOMElements.appearanceModal.closeBtn.addEventListener('click', () => {
                    hideModal(DOMElements.appearanceModal.modal);
                });

            const bgInput = document.getElementById('bg-gallery-input');
            if (bgInput) {
                bgInput.addEventListener('change', (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    if (file.size > 10 * 1024 * 1024) {
                        showNotification('背景图片不能超过10MB', 'error');
                        return;
                    }
                    if (file.size > 5 * 1024 * 1024) {
                        showNotification('文件较大，正在处理中...', 'info', 2000);
                    }
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const base64 = event.target.result;
                        savedBackgrounds.push({
                            id: `user-${Date.now()}`,
                            type: file.type === 'image/gif' ? 'gif' : 'image',
                            value: base64
                        });
                        saveBackgroundGallery();
                        renderBackgroundGallery();
                        applyBackground(base64);
                        localforage.setItem(getStorageKey('chatBackground'), base64);
                        window.XavierConversations?.defaultBackgroundChanged(base64);
                        showNotification('新背景已添加并应用', 'success');
                    };
                    reader.readAsDataURL(file);
                    e.target.value = '';
                });
            }

const autoSendToggle = document.getElementById('auto-send-toggle');
const autoSendControl = document.getElementById('auto-send-control');
const autoSendSlider = document.getElementById('auto-send-slider');
const autoSendValue = document.getElementById('auto-send-value');

const updateAutoSendUI = () => {
    autoSendToggle.classList.toggle('active', !!settings.autoSendEnabled);
    autoSendControl.style.display = settings.autoSendEnabled ? "flex" : "none";
    const currentVal = settings.autoSendInterval || 5;
    autoSendSlider.value = currentVal;
    autoSendValue.textContent = `${currentVal}分钟`;
};

updateAutoSendUI();

autoSendToggle.addEventListener('click', () => {
    settings.autoSendEnabled = !settings.autoSendEnabled;
    updateAutoSendUI();
    manageAutoSendTimer(); 
    throttledSaveData();
    showNotification(`主动发送已${settings.autoSendEnabled ? '开启' : '关闭'}`, 'success');
});

autoSendSlider.value = settings.autoSendInterval || 5;
autoSendValue.textContent = `${settings.autoSendInterval || 5}分钟`;

autoSendSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    settings.autoSendInterval = val;
    autoSendValue.textContent = `${val}分钟`;
});

autoSendSlider.addEventListener('change', () => {
    manageAutoSendTimer(); 
    throttledSaveData();
});

            const resetBgBtn = document.getElementById('reset-default-bg');
            if (resetBgBtn) {
                resetBgBtn.addEventListener('click', () => {
                    removeBackground();
                    renderBackgroundGallery();
                    showNotification('已移除背景图', 'success');
                });
            }
        }



        function initNewFeatureListeners() {
            const flEntry = document.getElementById('fortune-lenormand-function');
            if (flEntry) {
                flEntry.addEventListener('click', () => {
                    hideModal(DOMElements.advancedModal.modal);
                    generateFortune();
                    switchFLTab('fortune');
                    showModal(document.getElementById('fortune-lenormand-modal'));
                });

            }

            const _closeLenormandEl = document.getElementById('close-lenormand');
            if (_closeLenormandEl) _closeLenormandEl.addEventListener('click', () => {
                hideModal(document.getElementById('fortune-lenormand-modal'));
            });
    const envelopeEntryBtn = document.getElementById('envelope-function');
    if (envelopeEntryBtn) {
        envelopeEntryBtn.addEventListener('click', async () => {
            hideModal(DOMElements.advancedModal.modal);
            await loadEnvelopeData();
            await checkEnvelopeStatus();
            currentEnvTab = 'outbox';
            document.getElementById('env-tab-outbox').classList.add('active');
            document.getElementById('env-tab-inbox').classList.remove('active');
            document.getElementById('env-outbox-section').style.display = 'block';
            document.getElementById('env-inbox-section').style.display = 'none';
            document.getElementById('env-compose-form').style.display = 'none';
            document.getElementById('env-main-close-btn').style.display = 'flex';
            renderEnvelopeLists();
            showModal(document.getElementById('envelope-modal'));
        });
    }
    const qaEntryBtn = document.getElementById('qa-function');
    if (qaEntryBtn && !qaEntryBtn._qaBound) {
        qaEntryBtn._qaBound = true;
        qaEntryBtn.addEventListener('click', async () => {
            hideModal(DOMElements.advancedModal.modal);
            if (typeof window.openQaModal === 'function') await window.openQaModal();
        });
    }
    
    const galleryBanner = document.getElementById('gallery-banner-entry');
    if (galleryBanner) {
        galleryBanner.addEventListener('click', () => {
            window.open('https://aielin17.github.io/-/', '_blank');
        });
        galleryBanner.addEventListener('mousedown', () => { galleryBanner.style.transform = 'scale(0.97)'; });
        galleryBanner.addEventListener('mouseup', () => { galleryBanner.style.transform = 'scale(1)'; });
        galleryBanner.addEventListener('mouseleave', () => { galleryBanner.style.transform = 'scale(1)'; });
    }
const _sendEnvEl = document.getElementById('send-envelope');
if (_sendEnvEl) _sendEnvEl.addEventListener('click', handleSendEnvelope);

const _cancelEnvEl = document.getElementById('cancel-envelope');
if (_cancelEnvEl) _cancelEnvEl.addEventListener('click', () => {
    hideModal(document.getElementById('envelope-modal'));
});
            const closeFortune = document.getElementById('close-fortune');
            if (closeFortune) {
                closeFortune.addEventListener('click', () => {
                    hideModal(document.getElementById('fortune-lenormand-modal'));
                });
            }


            const _batchFavEl = document.getElementById('batch-favorite-function');
            if (_batchFavEl) _batchFavEl.addEventListener('click', () => {
                hideModal(DOMElements.favoritesModal.modal);
                window.XavierConversations?.openNative();
                if (!isBatchFavoriteMode) toggleBatchFavoriteMode();
            });

            initReplyLibraryListeners();


            
            DOMElements.anniversaryAnimation.closeBtn.addEventListener('click', () => {
                DOMElements.anniversaryAnimation.modal.classList.remove('active');
            });


            const _statsFuncEl = document.getElementById('stats-function');
            if (_statsFuncEl) _statsFuncEl.addEventListener('click', () => {
                hideModal(DOMElements.advancedModal.modal);
                showModal(DOMElements.statsModal.modal);
                window.XavierConversations.mountStatsRolePicker();
            });

            const coinFunctionBtn = document.getElementById('coin-function');
            if (coinFunctionBtn) {
                coinFunctionBtn.addEventListener('click', () => {
                    hideModal(DOMElements.advancedModal.modal);
                    handleCoinToss();
                });
            }
            document.getElementById('music-player-toggle').addEventListener('click', () => {
                hideModal(DOMElements.advancedModal.modal);
                window.MusicPlayer.open();
            });

               const annToggleBtn = document.getElementById('ann-toggle-btn');
               const annFormWrapper = document.getElementById('ann-form-wrapper');

               if (annToggleBtn && annFormWrapper) {
                   annToggleBtn.addEventListener('click', () => {
                       const isActive = annFormWrapper.classList.contains('active');
                       if (isActive) {
                           annFormWrapper.classList.remove('active');
                           annToggleBtn.classList.remove('active');
                       } else {
                           annFormWrapper.classList.add('active');
                           annToggleBtn.classList.add('active');
                           setTimeout(() => {
                               annFormWrapper.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                           }, 300);
                       }
                   });
               }

               // 月经记录功能
               initPeriodListeners();
           }  

        function getBubbleStyleName(style) {
            const names = {
                'standard': '标准',
                'rounded': '圆角',
                'rounded-large': '大圆角',
                'square': '方形'
            };
            return names[style] || '标准';
        }


        function initDataManagementListeners() {

            const _clearStorageEl = document.getElementById('clear-storage');
            if (_clearStorageEl) _clearStorageEl.addEventListener('click', clearAllAppData);

        }



        DOMElements.sessionModal.managerBtn.addEventListener('click', () => {
            renderSessionList(); showModal(DOMElements.sessionModal.modal);
        });
        DOMElements.sessionModal.createBtn.addEventListener('click', async () => {
            await createNewSession(false);
            renderSessionList();
            showNotification('新会话已创建', 'success');
        });

        DOMElements.sessionModal.list.addEventListener('click', (e) => {
            const item = e.target.closest('.session-item');
            if (!item) return;
            const sessionId = item.dataset.id;

            if (e.target.closest('.rename')) {
                const session = sessionList.find(s => s.id === sessionId);
                const newName = prompt('输入新的会话名称:', session.name);
                if (newName && newName.trim()) {
                    session.name = newName.trim();
                    localforage.setItem(`${APP_PREFIX}sessionList`, sessionList); 
                    renderSessionList();
                    showNotification('会话已重命名', 'success');
                }
            } else if (e.target.closest('.delete')) {
                if (sessionList.length <= 1) {
                    showNotification('无法删除最后一个会话', 'warning');
                    return;
                }
                if (confirm('确定要删除此会话及其所有聊天记录吗？此操作不可恢复')) {

                    const currentSessionId = SESSION_ID;

                    sessionList = sessionList.filter(s => s.id !== sessionId);
localforage.setItem(`${APP_PREFIX}sessionList`, sessionList);

// 同时清除 localStorage 和 localforage 中该会话的所有键
Object.keys(localStorage).forEach(key => {
    if (key.startsWith(`${APP_PREFIX}${sessionId}_`)) safeRemoveItem(key);
});
localforage.keys().then(keys => {
    keys.forEach(key => {
        if (key.startsWith(`${APP_PREFIX}${sessionId}_`)) {
            localforage.removeItem(key).catch(() => {});
        }
    });
}).catch(() => {});

if (sessionId === currentSessionId) {
    const newCurrentId = sessionList[0].id;
    localforage.setItem(`${APP_PREFIX}customThemes`, customThemes);
    window.location.hash = newCurrentId;
    window.location.reload();
} else {
    renderSessionList();
    showNotification('会话已删除', 'success');
}
                }
            } else {

                if (sessionId !== SESSION_ID) {
                    if (confirm('切换会话将刷新页面，确定要继续吗？')) {
                        window.location.hash = sessionId;
                        window.location.reload();
                    }
                }
            }
        });

        let temporaryMusicFloat = false;
        function syncFloatingMusicPlayer() {
            document.getElementById('player').classList.toggle('visible', settings.musicPlayerEnabled || temporaryMusicFloat);
        }
        function setFloatingMusicPlayer(enabled) {
            settings.musicPlayerEnabled = enabled;
            temporaryMusicFloat = false;
            syncFloatingMusicPlayer();
            throttledSaveData();
        }
        function showChatMusicPlayer() {
            temporaryMusicFloat = !settings.musicPlayerEnabled;
            document.getElementById('player').classList.remove('collapsed');
            syncFloatingMusicPlayer();
        }

        const initMusicPlayer = async () => {
    const latestSystemSongs = [
  {
    "title": "情话",
    "sub": "太多的情话，藏在我心里已经装不下",
    "url": "https://music.163.com/song/media/outer/url?id=491787693.mp3"
  },
  {
    "title": "爱，存在",
    "sub": "我要的爱，只在你身上存在",
    "url": "https://music.163.com/song/media/outer/url?id=864647494.mp3"
  },
  {
    "title": "I Still Want Your Love",
    "sub": "只你一个，我心意便满足",
    "url": "https://music.163.com/song/media/outer/url?id=1979192239.mp3"
  },
  {
    "title": "和你",
    "sub": "陪你到下个世纪，那是多么的幸运",
    "url": "https://music.163.com/song/media/outer/url?id=420401511.mp3"
  },
  {
    "title": "纠缠",
    "sub": "我只想和你纠缠",
    "url": "https://music.163.com/song/media/outer/url?id=477930622.mp3"
  },
  {
    "title": "gamble",
    "sub": "我会一直在，我保证",
    "url": "https://music.163.com/song/media/outer/url?id=1842902461.mp3"
  },
  {
    "title": "江南雪",
    "sub": "只一眼我便沦陷，沦陷在你的眉间",
    "url": "https://music.163.com/song/media/outer/url?id=2161991028.mp3"
  },
  {
    "title": "惦念你",
    "sub": "我想你 梦见你",
    "url": "https://music.163.com/song/media/outer/url?id=2666966672.mp3"
  },
  {
    "title": "Complicated",
    "sub": "你总是让我发现新的自己",
    "url": "https://music.163.com/song/media/outer/url?id=2060567211.mp3"
  },
  {
    "title": "红线",
    "sub": "月光下我们不只是暧昧",
    "url": "https://music.163.com/song/media/outer/url?id=3343519052.mp3"
  }
];

    const uploadCoverBtn = document.getElementById('upload-cover-btn');
    const coverInput = document.getElementById('cover-input');
    const vinylRecord = document.getElementById('vinyl-record-visual');

    const applyPlayerCover = (base64Data) => {
        if (base64Data) {
            vinylRecord.style.backgroundImage = `url(${base64Data})`;
            vinylRecord.style.backgroundSize = 'cover';
            vinylRecord.style.backgroundPosition = 'center';
            vinylRecord.style.backgroundColor = 'transparent';
            vinylRecord.classList.add('has-cover');
            vinylRecord.style.borderWidth = '1px';
        } else {
            vinylRecord.style.backgroundImage = '';
            vinylRecord.style.backgroundColor = '';
            vinylRecord.classList.remove('has-cover');
            vinylRecord.style.borderWidth = '2px';
        }
    };

const savedCover = safeGetItem(APP_PREFIX + 'playerCover');

    localforage.getItem(APP_PREFIX + 'playerCover').then(cover => { if(cover) applyPlayerCover(cover); });
    if (savedCover) applyPlayerCover(savedCover);

    uploadCoverBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (vinylRecord.classList.contains('has-cover')) {
            if (confirm('想要重置回默认的【主题色黑胶】样式吗？\n\n• 点击【确定】恢复默认\n• 点击【取消】选择新图片')) {
                localforage.removeItem(APP_PREFIX + 'playerCover');
                safeRemoveItem(APP_PREFIX + 'playerCover');
                applyPlayerCover(null);
                showNotification('已恢复默认黑胶样式', 'success');
                return;
            }
        }
        coverInput.click();
    });

    coverInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            showNotification('图片太大了，请上传 2MB 以内的图片', 'error');
            return;
        }
        cropImageToSquare(file, 200).then(base64Data => {
            try {
                localforage.setItem(APP_PREFIX + 'playerCover', base64Data);
                applyPlayerCover(base64Data);
                showNotification('专辑封面设置成功！', 'success');
            } catch (err) {
                console.error(err);
                showNotification('图片存储失败（可能超出了浏览器限制）', 'error');
            }
        }).catch(() => {
            showNotification('图片处理失败，请重试', 'error');
        });
        e.target.value = '';
    });

    let songs = [];
    try {
        const savedSongs = await localforage.getItem(APP_PREFIX + 'customSongs');
        if (savedSongs && Array.isArray(savedSongs) && savedSongs.length > 0) {
            songs = savedSongs;
        } else if (savedSongs && typeof savedSongs === 'string') {
            songs = JSON.parse(savedSongs);
            await localforage.setItem(APP_PREFIX + 'customSongs', songs);
        } else {
            const legacyStr = safeGetItem(APP_PREFIX + 'customSongs');
            if (legacyStr) {
                try {
                    songs = JSON.parse(legacyStr);
                    await localforage.setItem(APP_PREFIX + 'customSongs', songs);
                    safeRemoveItem(APP_PREFIX + 'customSongs');
                } catch(e) {
                    songs = [...latestSystemSongs];
                }
            } else {
                songs = [...latestSystemSongs];
            }
        }
    } catch(e) {
        console.error('加载歌单失败，使用默认歌单', e);
        songs = [...latestSystemSongs];
    }

    const player = document.getElementById('player');
    const miniView = document.getElementById('mini-view');
    const playlist = document.getElementById('playlist');
    const audio = document.getElementById('audio');
    const playBtn = document.getElementById('play-btn');
    const progressArea = document.getElementById('progress-area');

    const addSongModal = document.getElementById('add-song-modal');
    const newSongTitle = document.getElementById('new-song-title');
    const newSongSub = document.getElementById('new-song-sub');
    const newSongUrl = document.getElementById('new-song-url');
    const confirmAddSongBtn = document.getElementById('confirm-add-song');
    const cancelAddSongBtn = document.getElementById('cancel-add-song');
    const modalTitleElem = addSongModal.querySelector('.modal-title span');

    let currentIndex = 0;
    let isPlaying = false;
    let pendingAutoPlay = false;
    let loadingNeTrack = false;
    let neLoadToken = 0;
    const modeKey = APP_PREFIX + 'musicPlayMode';
    const lastTrackKey = APP_PREFIX + 'musicLastPlayedTrack';
    const modeLabels = { sequence: '顺序播放', single: '单曲循环', shuffle: '随机播放' };
    const storedMode = safeGetItem(modeKey);
    let playMode = Object.hasOwn(modeLabels, storedMode) ? storedMode : 'sequence';
    let editModeIndex = -1;
    let searchTerm = '';
    let isSearchVisible = false;

    function loadSong(index) {
        if (songs.length === 0) {
            audio.removeAttribute('src');
            audio.load();
            document.getElementById('music-title').textContent = '歌单为空';
            document.getElementById('music-subtitle').textContent = '';
            document.getElementById('icon-play').style.display = 'block';
            document.getElementById('icon-pause').style.display = 'none';
            player.classList.remove('playing');
            return;
        }
        if (index >= songs.length) index = 0;
        if (index < 0) index = songs.length - 1;

        const song = songs[index];
        document.getElementById('music-title').innerText = song.title;
        document.getElementById('music-subtitle').innerText = song.sub;
        const wantPlay = pendingAutoPlay || isPlaying;
        pendingAutoPlay = false;

        if (song.neId) {
            // 网易云直链带时间戳会过期，每次播放重新换取
            audio.removeAttribute('src');
            loadingNeTrack = true;
            const token = ++neLoadToken;
            window.neResolveUrl?.(song.neId, [song.title, song.sub].filter(Boolean).join(' ')).then(url => {
                // 期间用户又点了别的歌，这次结果作废，避免串台
                if (token !== neLoadToken) return;
                loadingNeTrack = false;
                audio.src = url;
                if (wantPlay) audio.play().catch(() => {});
            }).catch(e => {
                if (token !== neLoadToken) return;
                loadingNeTrack = false;
                showNotification(e.message || '这首歌暂时播放不了', 'error');
            });
        } else if (song.url) {
            audio.src = song.url;
            loadingNeTrack = false;
            if (wantPlay) audio.play().catch(() => {});
        }
        document.getElementById('progress-bar').style.width = '0%';
        updatePlaylistHighlight();
        window.MusicLibrary?.notify();
    }

    function togglePlay() {
        if (!audio.getAttribute('src')) {
            // 网易云歌曲要异步换直链，取址期间 src 是空的，不能当成空歌单
            if (loadingNeTrack) return;
            if (songs.length) {
                pendingAutoPlay = true;
                loadSong(currentIndex);
                return;
            }
            showNotification('播放列表为空', 'warning');
            return;
        }
        if (!audio.paused && !audio.ended) audio.pause();
        else audio.play().catch(error => {
            if (error.name !== 'AbortError') {
                showNotification('播放失败，请检查网络或链接是否有效', 'error');
            }
        });
    }

    window.selectMusicInviteTrack = (url, name) => {
        const index = songs.findIndex(song => song.url === url);
        if (index >= 0) {
            currentIndex = index;
            if (audio.src !== url) loadSong(index);
            else updatePlaylistHighlight();
        } else if (audio.src !== url) {
            audio.src = url;
            document.getElementById('music-subtitle').textContent = '';
            document.getElementById('progress-bar').style.width = '0%';
        }
        if (name) document.getElementById('music-title').textContent = name;
    };

    function nextSong() {
        if (window.MusicInvite?.playReservedNext()) return;
        if (songs.length === 0) return;
        const shouldPlay = isPlaying || audio.ended;
        if (playMode === 'single') { pendingAutoPlay = shouldPlay; loadSong(currentIndex); }
        else if (playMode === 'shuffle') currentIndex = Math.floor(Math.random() * songs.length);
        else currentIndex = (currentIndex + 1) % songs.length;
        if (playMode !== 'single') { pendingAutoPlay = shouldPlay; loadSong(currentIndex); }
        if (shouldPlay && audio.getAttribute('src')) audio.play().catch(() => {});
    }

    function prevSong() {
        if (songs.length === 0) return;
        currentIndex = (currentIndex - 1 + songs.length) % songs.length;
        pendingAutoPlay = isPlaying;
        loadSong(currentIndex);
        if (isPlaying && audio.getAttribute('src')) audio.play().catch(() => {});
    }

    function savePlaylist() {
        localforage.setItem(APP_PREFIX + 'customSongs', songs).catch(e => {
            console.error('歌单保存失败', e);
            showNotification('歌单保存失败，存储空间可能已满', 'error');
        });
        renderPlaylist();
        window.MusicLibrary?.notify();
    }

    function openEditModal(index) {
        const song = songs[index];
        if (!song) return;
        editModeIndex = index;
        newSongTitle.value = song.title;
        newSongSub.value = song.sub;
        // 网易云歌曲存的是 neId，直链每次播放现取，编辑时回填 ID 才能继续生效
        newSongUrl.value = song.url || (song.neId ? String(song.neId) : '');
        modalTitleElem.innerText = "编辑歌曲信息";
        confirmAddSongBtn.innerText = "保存修改";
        showModal(addSongModal);
    }

    function openAddModal() {
        editModeIndex = -1;
        newSongTitle.value = '';
        newSongSub.value = '';
        newSongUrl.value = '';
        modalTitleElem.innerText = "添加自定义歌曲";
        confirmAddSongBtn.innerText = "添加播放";
        showModal(addSongModal);
    }

    function renderPlaylist() {
        playlist.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'playlist-header';
        header.innerHTML = `
    <div class="pl-header-title">目录<span class="pl-header-count">${songs.length} 首</span></div>
    <div class="pl-header-actions">
        <button class="pl-icon-btn" id="pl-manage-btn" title="歌单管理"><i class="fas fa-folder-open"></i></button>
        <button class="pl-icon-btn ${isSearchVisible ? 'active' : ''}" id="pl-search-toggle" title="搜索"><i class="fas fa-search"></i></button>
        <button class="pl-icon-btn" id="pl-add-btn" title="添加歌曲"><i class="fas fa-plus"></i></button>
    </div>
    <input type="file" id="pl-import-input" accept=".json" style="display:none">
`;
        playlist.appendChild(header);

        const searchWrapper = document.createElement('div');
        searchWrapper.className = `playlist-search-wrapper ${isSearchVisible ? 'active' : ''}`;
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'playlist-search-input';
        searchInput.placeholder = '';
        searchInput.value = searchTerm;
        
        searchInput.addEventListener('input', (e) => {
            searchTerm = e.target.value.toLowerCase();
            renderListContent(contentDiv);
        });
        
        searchWrapper.appendChild(searchInput);
        playlist.appendChild(searchWrapper);

        const contentDiv = document.createElement('div');
        contentDiv.className = 'playlist-content';
        playlist.appendChild(contentDiv);

        renderListContent(contentDiv);

        header.querySelector('#pl-add-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            openAddModal();
            newSongTitle.focus();
        });
        header.querySelector('#pl-manage-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.5);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;animation:fadeIn 0.2s ease;';
            overlay.innerHTML = `
                <div style="background:var(--secondary-bg);border-radius:16px;padding:20px;width:280px;box-shadow:0 10px 40px rgba(0,0,0,0.3);border:1px solid var(--border-color);display:flex;flex-direction:column;gap:12px;">
                    <div style="text-align:center;font-weight:600;margin-bottom:5px;">歌单管理</div>
                    
                    <button id="_pl_opt_import" style="padding:12px;border-radius:10px;border:1px solid var(--border-color);background:var(--primary-bg);color:var(--text-primary);cursor:pointer;display:flex;align-items:center;gap:10px;font-size:14px;transition:0.2s;">
                        <div style="width:32px;height:32px;background:rgba(var(--accent-color-rgb),0.1);border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--accent-color);"><i class="fas fa-file-import"></i></div>
                        导入歌单文件
                    </button>
                    
                    <button id="_pl_opt_export" style="padding:12px;border-radius:10px;border:1px solid var(--border-color);background:var(--primary-bg);color:var(--text-primary);cursor:pointer;display:flex;align-items:center;gap:10px;font-size:14px;transition:0.2s;">
                        <div style="width:32px;height:32px;background:rgba(var(--accent-color-rgb),0.1);border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--accent-color);"><i class="fas fa-file-export"></i></div>
                        导出当前歌单
                    </button>
                    
                    <button id="_pl_opt_cancel" style="padding:10px;border:none;background:transparent;color:var(--text-secondary);cursor:pointer;font-size:13px;margin-top:5px;">取消</button>
                </div>
            `;
            document.body.appendChild(overlay);

            const closeOpt = () => overlay.remove();
            overlay.addEventListener('click', (ev) => { if(ev.target === overlay) closeOpt(); });
            const plOptCancelBtn = document.getElementById('_pl_opt_cancel');
            const plOptExportBtn = document.getElementById('_pl_opt_export');
            const plOptImportBtn = document.getElementById('_pl_opt_import');
            if (plOptCancelBtn) plOptCancelBtn.onclick = closeOpt;

            if (plOptExportBtn) plOptExportBtn.onclick = () => {
                closeOpt();
                if (songs.length === 0) {
                    showNotification('歌单为空，无法导出', 'warning');
                    return;
                }
                const dataStr = JSON.stringify(songs, null, 2);
                const blob = new Blob([dataStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `music-playlist-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                showNotification('歌单导出成功', 'success');
            };

            if (plOptImportBtn) plOptImportBtn.onclick = () => {
                closeOpt();
                const input = header.querySelector('#pl-import-input');
                if (input) input.click();
            };
        });
        header.querySelector('#pl-import-input').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const importedSongs = JSON.parse(ev.target.result);
                    if (!Array.isArray(importedSongs)) throw new Error('格式错误');
                    
                    if (confirm(`检测到 ${importedSongs.length} 首歌曲。\n点击【确定】覆盖当前歌单\n点击【取消】追加到当前歌单末尾`)) {
                        songs = importedSongs;
                        showNotification('歌单已覆盖', 'success');
                    } else {
                        songs = [...songs, ...importedSongs];
                        showNotification(`已追加 ${importedSongs.length} 首歌曲`, 'success');
                    }
                    
                    savePlaylist();
                    if (songs.length > 0 && currentIndex >= songs.length) {
                        currentIndex = 0;
                        loadSong(0);
                    }
                } catch (err) {
                    console.error(err);
                    showNotification('导入失败：文件格式不正确', 'error');
                }
            };
            reader.readAsText(file);
            e.target.value = ''; 
        });
        header.querySelector('#pl-search-toggle').addEventListener('click', (e) => {
            e.stopPropagation();
            isSearchVisible = !isSearchVisible;
            searchWrapper.classList.toggle('active', isSearchVisible);
            e.currentTarget.classList.toggle('active', isSearchVisible);
            if (isSearchVisible) {
                setTimeout(() => searchInput.focus(), 100);
            }
        });
    }

    function renderListContent(container) {
        container.innerHTML = '';
        
        const filteredSongs = songs.map((s, i) => ({...s, originalIndex: i}))
                                   .filter(s => s.title.toLowerCase().includes(searchTerm) || 
                                                s.sub.toLowerCase().includes(searchTerm));

        if (filteredSongs.length === 0) {
            container.innerHTML = `<div class="empty-search-result">未找到 "${searchTerm}" 相关歌曲</div>`;
            return;
        }

        filteredSongs.forEach((song) => {
            const realIndex = song.originalIndex;

            const div = document.createElement('div');
            div.className = 'playlist-item';
            if (realIndex === currentIndex) div.classList.add('playing');

            const highlightText = (text, term) => {
                if (!term) return text;
                const regex = new RegExp(`(${term})`, 'gi');
                return text.replace(regex, '<span class="highlight">$1</span>');
            };

            const displayTitle = highlightText(song.title, searchTerm);
            const displaySub = highlightText(song.sub, searchTerm);

            div.innerHTML = `
                <div class="song-info">
                    <div class="song-title-row">${displayTitle}</div>
                    <div class="song-sub-row">${displaySub}</div>
                </div>
                <div class="item-actions">
                    ${song.isCustom ? '<span class="custom-tag" title="自定义歌曲"></span>' : ''}
                    <span class="action-icon-btn delete" title="移除">&times;</span>
                </div>
            `;

            if (song.isCustom) {
                div.querySelector('.custom-tag').addEventListener('click', (e) => {
                    e.stopPropagation();
                    openEditModal(realIndex);
                });
            }

            div.querySelector('.delete').addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`确定移除《${song.title}》吗？`)) {
                    songs.splice(realIndex, 1);
                    savePlaylist();
                    
                    if (realIndex === currentIndex) {
                        if (songs.length > 0) {
                            currentIndex = realIndex % songs.length;
                            loadSong(currentIndex);
                            if (isPlaying) audio.play().catch(() => {});
                        } else {
                            audio.pause();
                            isPlaying = false;
                            loadSong(0);
                        }
                    } else if (realIndex < currentIndex) {
                        currentIndex--;
                    }
                }
            });

            div.addEventListener('click', (e) => {
                e.stopPropagation();
                currentIndex = realIndex;
                // 网易云歌曲换址是异步的，先标记待播，等地址回来自动播
                if (!isPlaying) pendingAutoPlay = true;
                loadSong(currentIndex);
                if (audio.getAttribute('src')) {
                    if (!isPlaying) togglePlay();
                    else audio.play().catch(() => {});
                }
            });

            container.appendChild(div);
        });
    }

    function updatePlaylistHighlight() {
        const contentDiv = playlist.querySelector('.playlist-content');
        if (contentDiv) renderListContent(contentDiv);
    }

    // 供歌词 / 目录使用：只读取当前曲目，不改变播放逻辑
    const currentSongInfo = () => {
        const song = songs[currentIndex];
        if (!song) return null;
        // 内置曲目存的是网易云外链，ID 在 URL 里，取出 ID 才能查歌词
        let neId = song.neId ? String(song.neId) : '';
        if (!neId && song.url) {
            const hit = /music\.163\.com\/song\/media\/outer\/url\?id=(\d+)/.exec(String(song.url));
            if (hit) neId = hit[1];
        }
        return {
            title: song.title || '',
            sub: song.sub || '',
            neId,
            index: currentIndex,
            total: songs.length
        };
    };
    window.MusicLibrary = {
        current: currentSongInfo,
        total: () => songs.length,
        notify: () => window.dispatchEvent(new CustomEvent('music-library-change'))
    };

    confirmAddSongBtn.addEventListener('click', async () => {
        const title = newSongTitle.value.trim();
        const sub = newSongSub.value.trim();
        const rawUrl = newSongUrl.value.trim();

        if (!title || !rawUrl) {
            showNotification('歌名和链接不能为空', 'error');
            return;
        }

        let url = rawUrl;
        let neId = null;
        const parsedNe = extractNeId(rawUrl);
        if (parsedNe) {
            confirmAddSongBtn.disabled = true;
            try {
                url = await resolvePlayableUrl(rawUrl, [title, sub].filter(Boolean).join(' '));
                neId = typeof parsedNe === 'string' ? parsedNe : null;
            } catch (e) {
                showNotification(e.message || '获取播放地址失败', 'error');
                confirmAddSongBtn.disabled = false;
                return;
            }
            confirmAddSongBtn.disabled = false;
        }

        const songData = {
            title,
            sub: sub || '未知艺术家',
            url,
            isCustom: true
        };
        if (neId) songData.neId = neId;

        if (editModeIndex >= 0) {
            songs[editModeIndex] = songData;
            showNotification('歌曲信息已修改', 'success');
        } else {
            songs.unshift(songData);
            showNotification('歌曲已添加', 'success');
            if (songs.length === 1) loadSong(0);
        }

        searchTerm = '';
        savePlaylist();
        newSongTitle.value = '';
        newSongSub.value = '';
        newSongUrl.value = '';
        hideModal(addSongModal);
    });

    cancelAddSongBtn.addEventListener('click', () => {
        hideModal(addSongModal);
    });

    // ===== 网易云：链接解析 / 搜索 / 播放地址换取 =====
    // 2leo 是网易云原生接口的镜像，支持 search / cloudsearch / playlist / song/url
    const NE_API = 'https://api.2leo.top';
    const neCache = new Map();
    let neQueue = Promise.resolve();
    const neRequest = async (path, params) => {
        const query = new URLSearchParams(params || {}).toString();
        const resp = await fetch(NE_API + path + (query ? '?' + query : ''), { cache: 'no-store' });
        if (resp.status === 429 || resp.status === 503) {
            await new Promise(r => setTimeout(r, 1200));
            const retry = await fetch(NE_API + path + (query ? '?' + query : ''), { cache: 'no-store' });
            if (!retry.ok) throw new Error('网络错误 ' + retry.status);
            return retry.json();
        }
        if (!resp.ok) throw new Error('网络错误 ' + resp.status);
        return resp.json();
    };
    const neFetchJson = (path, params) => {
        const task = neQueue.then(() => neRequest(path, params), () => neRequest(path, params));
        neQueue = task.catch(() => {});
        return task;
    };
    // 接口把地址写成 http://，HTTPS 页面会被浏览器按混合内容拦掉，统一升级
    const toHttps = (url) => url ? String(url).replace(/^http:\/\//i, 'https://') : '';

    // 登录后走自己的账号取直链，VIP 曲目这时才有地址
    const neResolveByAccount = async (id) => {
        const ck = neCookieParam();
        if (!ck) return '';
        try {
            const data = await neFetchJson('/song/url/v1', {
                id: String(id), level: 'exhigh', cookie: ck, timestamp: Date.now()
            });
            const url = toHttps(data?.data?.[0]?.url || '');
            return /^https:\/\//.test(url) ? url : '';
        } catch (e) {
            return '';
        }
    };
    const neResolveAnonymous = async (id) => {
        try {
            const data = await neFetchJson('/song/url', { id: String(id), timestamp: Date.now() });
            const url = toHttps(data?.data?.[0]?.url || '');
            return /^https:\/\//.test(url) ? url : '';
        } catch (e) {
            return '';
        }
    };
    const neResolveUrl = async (id) => {
        const key = String(id);
        const hit = neCache.get(key);
        // 网易云直链带时间戳，大约 20 分钟过期，缓存超过 10 分钟就重新取
        if (hit && Date.now() - hit.at < 600000) return hit.url;
        let url = await neResolveByAccount(key);
        if (!url) url = await neResolveAnonymous(key);
        // 代理接口挂掉时兜底：网易官方外链会 302 到真实音频，免费歌曲照样能放
        if (!url) {
            try {
                const resp = await fetch('https://music.163.com/song/media/outer/url?id=' + key + '.mp3', {
                    method: 'HEAD', redirect: 'follow', cache: 'no-store'
                });
                if (resp.ok && /music\.126\.net/.test(resp.url)) url = toHttps(resp.url);
            } catch (e) {}
        }
        if (!url) throw new Error('这首歌拿不到播放地址，可能已下架或需要 VIP（请扫码登录后重试）');
        neCache.set(key, { url, at: Date.now() });
        return url;
    };
    const extractNeId = (text) => {        const raw = String(text || '').trim();
        const direct = /^\d{4,}$/.exec(raw);
        if (direct) return direct[0];
        const fromSong = /music\.163\.com\/(?:#\/)?song\?id=(\d+)/.exec(raw);
        if (fromSong) return fromSong[1];
        const fromPlaylist = /music\.163\.com\/(?:#\/)?(?:playlist|discover\/toplist)\?id=(\d+)/.exec(raw);
        if (fromPlaylist) return { playlist: fromPlaylist[1] };
        const fromMy = /music\.163\.com\/playlist\?id=(\d+)/.exec(raw);
        if (fromMy) return { playlist: fromMy[1] };
        const fromShort = /163cn\.tv\/([A-Za-z0-9]+)/.exec(raw);
        if (fromShort) return { short: fromShort[1] };
        return null;
    };
    // 搜索结果是网易云原生结构：歌手在 ar[]，旧接口是 artist
    const neArtist = (item) => {
        if (Array.isArray(item.ar)) return item.ar.map(a => a.name).filter(Boolean).join(' / ');
        if (Array.isArray(item.artist)) return item.artist.join(' / ');
        return item.artist || '';
    };

    const neResults = document.getElementById('ne-search-results');
    const neSearchInput = document.getElementById('ne-search-input');
    const neSearchBtn = document.getElementById('ne-search-btn');

    const renderNeResults = (list) => {
        if (!neResults) return;
        if (!list || !list.length) {
            neResults.innerHTML = '<div style="font-size:12px;color:var(--text-secondary);padding:8px;">没搜到，换个关键词试试</div>';
            return;
        }
        neResults.innerHTML = list.slice(0, 12).map((item, i) => (
            '<button type="button" class="ne-result-item" data-idx="' + i + '" ' +
            'style="display:block;width:100%;text-align:left;padding:8px 10px;border:0;border-bottom:1px solid var(--border-color);background:transparent;cursor:pointer;color:var(--text-primary);">' +
            '<div style="font-size:13px;">' + escapeHtmlText(String(item.name || '')) + '</div>' +
            '<div style="font-size:11px;color:var(--text-secondary);">' + escapeHtmlText(String(neArtist(item) || '')) + '</div>' +
            '</button>'
        )).join('');
        neResults._list = list;
    };

    const runNeSearch = async () => {
        const keyword = (neSearchInput?.value || '').trim();
        if (!keyword) return;
        if (neResults) neResults.innerHTML = '<div style="font-size:12px;color:var(--text-secondary);padding:8px;">搜索中…</div>';
        try {
            const data = await neFetchJson('/cloudsearch', { keywords: keyword, limit: 12, type: 1, timestamp: Date.now() });
            renderNeResults(data?.result?.songs || []);
        } catch (e) {
            if (neResults) neResults.innerHTML = '<div style="font-size:12px;color:var(--text-secondary);padding:8px;">搜索失败：' + escapeHtmlText(String(e.message || '网络异常')) + '</div>';
        }
    };

    neSearchBtn?.addEventListener('click', runNeSearch);
    neSearchInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runNeSearch(); } });

    neResults?.addEventListener('click', (e) => {
        const btn = e.target.closest('.ne-result-item');
        if (!btn) return;
        const list = neResults._list || [];
        const item = list[Number(btn.dataset.idx)];
        if (!item) return;
        newSongTitle.value = item.name || '';
        newSongSub.value = neArtist(item);
        newSongUrl.value = String(item.id);
        neResults.innerHTML = '';
        showNotification('已填入，点「添加播放」即可', 'success');
    });

    // 音源入口：填的是网易云 ID / 链接时自动换直链，其它情况按原样播放
    const resolvePlayableUrl = async (rawUrl, hint) => {
        const ne = extractNeId(rawUrl);
        if (!ne) return rawUrl;
        if (ne.playlist) throw new Error('这是歌单链接，请用上面的「导入」按钮');
        if (ne.short) throw new Error('短链需要先在浏览器打开一次，把完整链接贴进来');
        return neResolveUrl(ne, hint);
    };
    window.resolvePlayableUrl = resolvePlayableUrl;
    window.neResolveUrl = neResolveUrl;

    // ===== 歌词 =====
    const neLyricCache = new Map();
    const parseLrc = (text) => {
        const lines = [];
        const stamp = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
        for (const raw of String(text || '').split(/\r?\n/)) {
            const tags = [];
            let match;
            stamp.lastIndex = 0;
            while ((match = stamp.exec(raw))) {
                const ms = match[3] ? Number(match[3].padEnd(3, '0')) : 0;
                tags.push(Number(match[1]) * 60 + Number(match[2]) + ms / 1000);
            }
            if (!tags.length) continue;
            const content = raw.replace(/\[[^\]]*\]/g, '').trim();
            if (!content) continue;
            for (const time of tags) lines.push({ time, text: content });
        }
        lines.sort((a, b) => a.time - b.time);
        return lines;
    };

    const neLyric = async (id) => {
        const key = String(id);
        if (neLyricCache.has(key)) return neLyricCache.get(key);
        const task = (async () => {
            try {
                const data = await neFetchJson('/lyric', { id: key, timestamp: Date.now() });
                const original = data?.lrc?.lyric || '';
                const lines = parseLrc(original);
                if (lines.length) return { lines, extra: [] };
                // 没有时间轴时退化成纯文本，按行铺开
                const plain = String(original).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
                return { lines: plain.map(text => ({ time: -1, text })), extra: [] };
            } catch (e) {
                return { lines: [], extra: [] };
            }
        })();
        neLyricCache.set(key, task);
        return task;
    };
    window.neLyric = neLyric;
    window.parseLrc = parseLrc;

    // ===== 歌单整单导入 =====
    const nePlaylistInput = document.getElementById('ne-playlist-input');
    const nePlaylistBtn = document.getElementById('ne-playlist-btn');
    const nePlaylistStatus = document.getElementById('ne-playlist-status');

    const setNePlaylistStatus = (text, isErr) => {
        if (!nePlaylistStatus) return;
        nePlaylistStatus.style.display = text ? 'block' : 'none';
        nePlaylistStatus.style.color = isErr ? '#e05a4f' : 'var(--text-secondary)';
        nePlaylistStatus.textContent = text || '';
    };

    const nePlaylistId = (text) => {
        const parsed = extractNeId(text);
        if (parsed && typeof parsed === 'object' && parsed.playlist) return parsed.playlist;
        const loose = /(?:playlist|toplist)[^0-9]{0,20}(\d{5,})/.exec(String(text || ''));
        return loose ? loose[1] : '';
    };

    const importNePlaylist = async () => {
        const raw = (nePlaylistInput?.value || '').trim();
        if (!raw) { setNePlaylistStatus('先把歌单链接粘进来', true); return; }
        const pid = nePlaylistId(raw);
        if (!pid) { setNePlaylistStatus('没认出歌单 ID，链接里应该带 playlist?id=数字', true); return; }

        if (nePlaylistBtn) nePlaylistBtn.disabled = true;
        try {
            setNePlaylistStatus('正在读取歌单信息…');
            // 带上登录凭证，自己的私密歌单也能读；没登录就是公开访问
            const ck = neCookieParam();
            const detail = await neFetchJson('/playlist/detail', ck ? { id: pid, cookie: ck, timestamp: Date.now() } : { id: pid, timestamp: Date.now() });
            const meta = detail?.playlist;
            if (!meta) throw new Error('歌单不存在或接口没返回数据');
            const total = Number(meta.trackCount) || 0;
            setNePlaylistStatus('《' + meta.name + '》共 ' + total + ' 首，正在拉取…');

            const all = [];
            let offset = 0;
            // 接口单次最多返回 1000 首，按页拉直到拿满
            while (offset < total || offset === 0) {
                const page = await neFetchJson('/playlist/track/all', ck
                    ? { id: pid, limit: 500, offset, cookie: ck, timestamp: Date.now() }
                    : { id: pid, limit: 500, offset, timestamp: Date.now() });
                const list = Array.isArray(page?.songs) ? page.songs : [];
                if (!list.length) break;
                all.push(...list);
                offset += list.length;
                if (all.length >= total) break;
                setNePlaylistStatus('《' + meta.name + '》已拉取 ' + all.length + '/' + total + ' 首…');
                if (offset > 5000) break;
            }
            if (!all.length) throw new Error('这个歌单里没有拉到歌曲');

            // 已经在歌单里的 neId 记下来，重复导入不会出现两份
            const exists = new Set(songs.filter(s => s.neId).map(s => String(s.neId)));
            const added = [];
            for (const item of all) {
                const id = String(item.id || '');
                if (!id || exists.has(id)) continue;
                exists.add(id);
                added.push({
                    title: item.name || '未命名',
                    sub: neArtist(item) || (item.al?.name || '未知艺术家'),
                    url: '',
                    isCustom: true,
                    neId: id
                });
            }
            if (!added.length) {
                setNePlaylistStatus('这 ' + all.length + ' 首都在歌单里了，没有新增', true);
                return;
            }
            // 插到最前面，保持歌单原有顺序
            songs.unshift(...added);
            savePlaylist();
            updatePlaylistHighlight();
            if (!audio.getAttribute('src') && songs.length) loadSong(0);
            setNePlaylistStatus('导入完成：新增 ' + added.length + ' 首' + (all.length > added.length ? '，跳过重复 ' + (all.length - added.length) + ' 首' : ''));
            showNotification('已导入 ' + added.length + ' 首歌', 'success');
            if (nePlaylistInput) nePlaylistInput.value = '';
        } catch (e) {
            setNePlaylistStatus('导入失败：' + String(e.message || '网络异常'), true);
        } finally {
            if (nePlaylistBtn) nePlaylistBtn.disabled = false;
        }
    };

    nePlaylistBtn?.addEventListener('click', importNePlaylist);
    nePlaylistInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); importNePlaylist(); } });

    // ===== 网易云扫码登录：登录后 VIP 歌曲用自己的账号取直链 =====
    // 登录接口支持 ?cookie= 传凭证，纯静态站点也能用；只存 MUSIC_U 这一个键
    const NE_LOGIN_API = 'https://api.2leo.top';
    const NE_COOKIE_KEY = 'neMusicCookieV1';
    const neLoginApi = async (path, params) => {
        const query = new URLSearchParams(params || {}).toString();
        const resp = await fetch(NE_LOGIN_API + path + (query ? '?' + query : ''), { cache: 'no-store' });
        if (!resp.ok) throw new Error('登录接口异常 ' + resp.status);
        return resp.json();
    };
    const neGetCookie = () => {
        try { return localStorage.getItem(NE_COOKIE_KEY) || ''; } catch (e) { return ''; }
    };
    const neCookieParam = (cookie) => {
        const raw = cookie || neGetCookie();
        if (!raw) return '';
        // 只要 MUSIC_U，别的键留着反而会让网易判成无效 cookie
        const m = /MUSIC_U=([^;]+)/.exec(raw);
        return m ? 'MUSIC_U=' + m[1] : raw;
    };
    const neSetCookie = (raw) => {
        const val = neCookieParam(raw);
        try {
            if (val && /MUSIC_U=/.test(val)) localStorage.setItem(NE_COOKIE_KEY, val);
            else localStorage.removeItem(NE_COOKIE_KEY);
        } catch (e) {}
    };

    const neLoginStatusEl = document.getElementById('ne-login-status');
    const neLoginOpenBtn = document.getElementById('ne-login-open');
    const neLoginModal = document.getElementById('ne-login-modal');
    const neQrBox = document.getElementById('ne-qr-box');
    const neQrTip = document.getElementById('ne-qr-tip');
    const neQrHint = document.getElementById('ne-qr-hint');
    let neQrTimer = null;
    let neQrKey = '';
    let neQrOpenedAt = 0;

    const renderNeLoginState = (nickname) => {
        if (neLoginOpenBtn) {
            neLoginOpenBtn.textContent = nickname ? '已登录' : '扫码登录';
            neLoginOpenBtn.classList.toggle('logged-in', !!nickname);
        }
        if (neLoginStatusEl) {
            neLoginStatusEl.textContent = nickname
                ? '已登录：' + nickname + '，VIP 歌曲可以直接播放'
                : '网易云未登录，只能播放免费歌曲';
        }
    };

    const stopNeQrPolling = () => {
        if (neQrTimer) { clearInterval(neQrTimer); neQrTimer = null; }
    };

    const setNeQrTip = (text, cls) => {
        if (!neQrHint) return;
        neQrHint.textContent = text;
        neQrHint.className = 'ne-qr-hint' + (cls ? ' ' + cls : '');
    };

    const loadNeQrCode = async () => {
        stopNeQrPolling();
        neQrKey = '';
        neQrOpenedAt = Date.now();
        if (neQrBox) neQrBox.innerHTML = '<div class="ne-qr-tip">正在获取二维码…</div>';
        setNeQrTip('打开网易云音乐 App，点左上角「扫一扫」');
        try {
            const keyResp = await neLoginApi('/login/qr/key', { timestamp: Date.now() });
            const key = keyResp?.data?.unikey;
            if (!key) throw new Error('二维码获取失败');
            neQrKey = key;
            const createResp = await neLoginApi('/login/qr/create', { key, qrimg: true, timestamp: Date.now() });
            const qrimg = createResp?.data?.qrimg;
            if (!qrimg) throw new Error('二维码图片获取失败');
            if (neQrBox) neQrBox.innerHTML = '<img alt="网易云登录二维码" src="' + qrimg + '">';
            neQrTimer = setInterval(pollNeQr, 2000);
        } catch (e) {
            if (neQrBox) neQrBox.innerHTML = '<div class="ne-qr-tip">二维码加载失败</div>';
            setNeQrTip('二维码加载失败：' + String(e.message || '网络异常') + '，点「刷新二维码」重试', 'err');
        }
    };

    const pollNeQr = async () => {
        if (!neQrKey) return;
        // 二维码 5 分钟过期，别一直轮询
        if (Date.now() - neQrOpenedAt > 300000) {
            stopNeQrPolling();
            setNeQrTip('二维码已过期，点「刷新二维码」重新获取', 'err');
            return;
        }
        try {
            const resp = await neLoginApi('/login/qr/check', { key: neQrKey, timestamp: Date.now() });
            const code = Number(resp?.code);
            if (code === 800) {
                stopNeQrPolling();
                setNeQrTip('二维码已过期，点「刷新二维码」重新获取', 'err');
            } else if (code === 802) {
                setNeQrTip('已扫码，请在手机上点「确认登录」', 'ok');
            } else if (code === 803) {
                stopNeQrPolling();
                neSetCookie(resp.cookie || '');
                if (!neGetCookie()) {
                    setNeQrTip('登录成功但没拿到凭证，请重试', 'err');
                    return;
                }
                neCache.clear();
                setNeQrTip('登录成功', 'ok');
                const nickname = await fetchNeLoginName();
                renderNeLoginState(nickname);
                setTimeout(() => { if (neLoginModal) hideModal(neLoginModal); }, 900);
            }
        } catch (e) {}
    };

    const fetchNeLoginName = async () => {
        const ck = neCookieParam();
        if (!ck) return '';
        try {
            const resp = await neLoginApi('/login/status', { cookie: ck, timestamp: Date.now() });
            return resp?.data?.profile?.nickname || resp?.profile?.nickname || '';
        } catch (e) {
            return '';
        }
    };

    const openNeLoginModal = async () => {
        if (!neLoginModal) return;
        showModal(neLoginModal);
        const nickname = await fetchNeLoginName();
        if (nickname) {
            renderNeLoginState(nickname);
            setNeQrTip('当前已登录：' + nickname + '。要换账号就重新扫码', 'ok');
        }
        await loadNeQrCode();
    };

    neLoginOpenBtn?.addEventListener('click', openNeLoginModal);
    document.getElementById('ne-login-refresh')?.addEventListener('click', loadNeQrCode);
    document.getElementById('ne-login-close')?.addEventListener('click', () => {
        stopNeQrPolling();
        if (neLoginModal) hideModal(neLoginModal);
    });

    // 启动时同步一下登录状态（有 cookie 才请求）
    if (neGetCookie()) {
        renderNeLoginState('');
        fetchNeLoginName().then((name) => { if (name) renderNeLoginState(name); });
    }

    const playerInset = 8;
    let preferredPlayerPosition;
    const clampPlayerPosition = (position, size, viewport) =>
        Math.max(playerInset, Math.min(position, viewport - size - playerInset));

    function positionPlayer(left, top) {
        if (!player.offsetWidth || !player.offsetHeight) return;
        const rect = player.getBoundingClientRect();
        preferredPlayerPosition ??= { left: rect.left, top: rect.top };
        const x = clampPlayerPosition(left ?? preferredPlayerPosition.left, player.offsetWidth, window.innerWidth);
        const y = clampPlayerPosition(top ?? preferredPlayerPosition.top, player.offsetHeight, window.innerHeight);
        if (left !== undefined && top !== undefined) preferredPlayerPosition = { left: x, top: y };
        if (x !== rect.left) player.style.left = x + 'px';
        if (y !== rect.top) player.style.top = y + 'px';
    }

    function setupDrag() {
        let isDragging = false, startX, startY, initialLeft, initialTop, hasMoved = false;
        const dragStart = (e) => {
            if (e.target.closest('.btn') || e.target.closest('.progress-wrapper') || e.target.closest('.playlist-popup')) return;
            const event = e.type === 'touchstart' ? e.touches[0] : e;
            isDragging = true; hasMoved = false;
            startX = event.clientX; startY = event.clientY;
            const rect = player.getBoundingClientRect();
            initialLeft = rect.left; initialTop = rect.top;
            player.style.transition = 'none';
        };
        const dragMove = (e) => {
            if (!isDragging) return;
            if (e.cancelable) e.preventDefault();
            const event = e.type === 'touchmove' ? e.touches[0] : e;
            const dx = event.clientX - startX;
            const dy = event.clientY - startY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved = true;

            if (hasMoved) positionPlayer(initialLeft + dx, initialTop + dy);
        };
        const dragEnd = () => {
            if (!isDragging) return;
            isDragging = false;
            player.style.transition = '';
        };
        player.addEventListener('mousedown', dragStart);
        document.addEventListener('mousemove', dragMove);
        document.addEventListener('mouseup', dragEnd);
        player.addEventListener('touchstart', dragStart, { passive: false });
        document.addEventListener('touchmove', dragMove, { passive: false });
        document.addEventListener('touchend', dragEnd);
        document.addEventListener('touchcancel', dragEnd);
        window.addEventListener('resize', () => positionPlayer());
        if (typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(() => positionPlayer());
            observer.observe(player);
        }

        miniView.addEventListener('click', () => {
            if (!hasMoved && player.classList.contains('collapsed')) {
                player.classList.remove('collapsed');
                positionPlayer();
            }
        });
    }

    playBtn.addEventListener('click', togglePlay);
    const _next_btnEl = document.getElementById('next-btn');
    if (_next_btnEl) _next_btnEl.addEventListener('click', nextSong);
    const _prev_btnEl = document.getElementById('prev-btn');
    if (_prev_btnEl) _prev_btnEl.addEventListener('click', prevSong);
    const _minimize_btnEl = document.getElementById('minimize-btn');
    if (_minimize_btnEl) _minimize_btnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        player.classList.add('collapsed');
        temporaryMusicFloat = false;
        syncFloatingMusicPlayer();
        positionPlayer();
    });

    progressArea.addEventListener('click', (e) => {
        const width = progressArea.clientWidth;
        const clickX = e.offsetX;
        const duration = audio.duration;
        if (duration) audio.currentTime = (clickX / width) * duration;
    });

    audio.addEventListener('timeupdate', (e) => {
        const { duration, currentTime } = e.target;
        if (duration) document.getElementById('progress-bar').style.width = `${(currentTime / duration) * 100}%`;
    });
    audio.addEventListener('ended', nextSong);

    const modeButton = document.getElementById('mode-btn');
    function syncMode() {
        document.getElementById('icon-loop').style.display = playMode === 'sequence' ? 'block' : 'none';
        document.getElementById('icon-single').style.display = playMode === 'single' ? 'block' : 'none';
        document.getElementById('icon-shuffle').style.display = playMode === 'shuffle' ? 'block' : 'none';
        modeButton.dataset.mode = playMode;
        modeButton.title = modeLabels[playMode];
        modeButton.setAttribute('aria-label', modeLabels[playMode] + '，点击切换');
    }
    modeButton.addEventListener('click', () => {
        const modes = Object.keys(modeLabels);
        playMode = modes[(modes.indexOf(playMode) + 1) % modes.length];
        safeSetItem(modeKey, playMode);
        syncMode();
        showNotification(modeLabels[playMode], 'info', 1000);
    });
    syncMode();

    function syncPlayback() {
        isPlaying = !audio.paused && !audio.ended;
        document.getElementById('icon-play').style.display = isPlaying ? 'none' : 'block';
        document.getElementById('icon-pause').style.display = isPlaying ? 'block' : 'none';
        player.classList.toggle('playing', isPlaying);
    }
    ['play', 'pause', 'error', 'emptied'].forEach(event => audio.addEventListener(event, syncPlayback));

    audio.addEventListener('playing', () => {
        if (!audio.getAttribute('src')) return;
        safeSetItem(lastTrackKey, {
            url: audio.src,
            title: document.getElementById('music-title').textContent,
            sub: document.getElementById('music-subtitle').textContent,
            inPlaylist: songs.some(song => song.url === audio.src)
        });
    });

    let lastTrack;
    try { lastTrack = JSON.parse(safeGetItem(lastTrackKey) || 'null'); } catch {}
    const savedIndex = songs.findIndex(song => song.url === lastTrack?.url);
    if (savedIndex >= 0) {
        currentIndex = savedIndex;
        loadSong(currentIndex);
    } else if (lastTrack?.inPlaylist === false && /^https?:\/\//i.test(lastTrack.url)) {
        window.selectMusicInviteTrack(lastTrack.url, lastTrack.title);
        document.getElementById('music-subtitle').textContent = lastTrack.sub || '';
    } else loadSong(0);
    renderPlaylist();
    setupDrag();

    syncFloatingMusicPlayer();
};

        function initCoreListeners() {

            DOMElements.chatContainer.addEventListener('scroll', () => {
                const container = DOMElements.chatContainer;
                if (!container) return;
                if (container.scrollTop < 50 && !isLoadingHistory && messages.length > displayedMessageCount) {
                    if (typeof loadMoreHistory === 'function') loadMoreHistory();
                }
            });

            const input = DOMElements.messageInput;
            const submitDraft = () => DOMElements.sendBtn.click();
            DOMElements.sendBtn.addEventListener('click', () => isBatchMode ? addToBatch() : sendMessage());
            let allowLineBreak = false;
            input.addEventListener('keydown', event => {
                if (event.key !== 'Enter') return;
                if (event.shiftKey || event.isComposing || event.keyCode === 229) {
                    allowLineBreak = true;
                    setTimeout(() => { allowLineBreak = false; }, 0);
                    return;
                }
                event.preventDefault();
                if (!event.repeat) submitDraft();
            });
            input.addEventListener('beforeinput', event => {
                // 部分手机键盘直接发出换行输入事件，没有 Enter 键盘事件。
                if (event.inputType !== 'insertLineBreak' && event.inputType !== 'insertParagraph') return;
                if (allowLineBreak || event.isComposing || !event.cancelable) return;
                event.preventDefault();
                submitDraft();
            });
            input.addEventListener('input', () => {
                input.style.height = 'auto';
                input.style.height = Math.min(input.scrollHeight + 2, 120) + 'px';
            });

            const mediaToggle = document.getElementById('chat-media-toggle');
            const mediaPanel = document.getElementById('chat-media-panel');
            const inputArea = mediaPanel.closest('.input-area-wrapper');
            const chatArea = inputArea.closest('.main-chat-area');
            const chat = DOMElements.chatContainer;
            const heightProperty = '--chat-input-area-height';
            function syncInputAreaHeight() {
                const height = inputArea.getBoundingClientRect().height;
                if (!height || chatArea.style.getPropertyValue(heightProperty) === height + 'px') return;
                const additional = document.getElementById('xv-thread');
                const scrollport = additional && !additional.hidden ? additional : chat;
                const atBottom = scrollport.clientHeight && scrollport.scrollHeight - scrollport.scrollTop - scrollport.clientHeight < 90;
                chatArea.style.setProperty(heightProperty, height + 'px');
                if (atBottom) scrollport.scrollTo({top: scrollport.scrollHeight, behavior: 'instant'});
            }
            if (typeof ResizeObserver !== 'undefined') new ResizeObserver(syncInputAreaHeight).observe(inputArea);
            else window.addEventListener('resize', syncInputAreaHeight);
            syncInputAreaHeight();
            function setMediaOpen(open) {
                if (mediaPanel.hidden === !open) return;
                mediaPanel.hidden = !open;
                mediaToggle.setAttribute('aria-expanded', String(open));
                syncInputAreaHeight();
            }
            mediaToggle.addEventListener('click', () => {
                if (!mediaPanel.hidden) {
                    setMediaOpen(false);
                    return;
                }
                input.blur();
                document.getElementById('user-sticker-picker').classList.remove('active');
                document.getElementById('continue-sub-btns').classList.remove('active');
                setMediaOpen(true);
            });
            document.getElementById('chat-games-btn').addEventListener('click', () => {
                setMediaOpen(false);
                window.ChatGames?.open();
            });
            document.getElementById('chat-quick-survey-btn').addEventListener('click', () => {
                setMediaOpen(false);
                window.openQaModal('chat-fast');
            });
            document.getElementById('chat-qa-btn')?.addEventListener('click', () => {
                window.QALive?.openFromChat?.();
            });
            document.getElementById('chat-qa-home-btn')?.addEventListener('click', () => {
                setMediaOpen(false);
                window.openQaModal?.();
            });
            document.getElementById('chat-music-btn').addEventListener('click', () => {
                window.MusicPlayer?.useChatInviteTarget();
                showChatMusicPlayer();
            });
            document.getElementById('chat-decision-btn').addEventListener('click', () => document.getElementById('decision-function')?.click());
            mediaPanel.addEventListener('click', event => {
                if (event.target.closest('button')) {
                    if (mediaPanel.contains(document.activeElement)) mediaToggle.focus();
                    setMediaOpen(false);
                }
            });
            document.addEventListener('click', event => {
                if (!mediaPanel.contains(event.target) && !mediaToggle.contains(event.target)) setMediaOpen(false);
            });
            document.getElementById('combo-btn').addEventListener('click', () => setMediaOpen(false));
            document.getElementById('continue-btn').addEventListener('click', () => setMediaOpen(false));
            input.addEventListener('focus', () => setMediaOpen(false));
            document.addEventListener('keydown', event => {
                if (event.key !== 'Escape' || mediaPanel.hidden) return;
                setMediaOpen(false);
                mediaToggle.focus();
            });


            DOMElements.attachmentBtn.addEventListener('click', () => {
                const conversationId = window.XavierConversations?.openConversationId();

                const modal = document.createElement('div');
                modal.className = 'modal image-upload-modal';
                modal.style.cssText = `
            display: flex !important;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.7);
            z-index: 9999;
            align-items: center;
            justify-content: center;
            backdrop-filter: blur(8px);
            opacity: 0;
            transition: opacity 0.3s ease;
            `;

                modal.innerHTML = `
            <div class="modal-content" style="
            z-index: 10000;
            position: relative;
            background-color: var(--secondary-bg);
            border-radius: var(--radius);
            padding: 24px;
            width: 90%;
            max-width: 400px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
            transform: translateY(20px);
            opacity: 0;
            transition: all 0.3s ease;
            ">
            <div class="modal-title"><i class="fas fa-image"></i><span>发送图片</span></div>
            <div style="margin-bottom: 16px;">
            <div style="display: flex; gap: 10px; margin-bottom: 10px;">
            <button class="modal-btn modal-btn-secondary upload-mode-btn active" id="upload-image-file-btn" style="flex: 1;">选择文件</button>
            <button class="modal-btn modal-btn-secondary upload-mode-btn" id="paste-image-url-btn" style="flex: 1;">粘贴URL</button>
            </div>
            <input type="file" class="modal-input" id="image-file-input" accept="image/*">
            <input type="text" class="modal-input" id="image-url-input" placeholder="输入图片URL地址" style="display: none;">
            <div id="image-preview" style="text-align: center; margin-top: 10px; display: none;">
            <img id="preview-chat-image" style="max-width: 200px; max-height: 200px; border-radius: 8px; border: 2px solid var(--border-color);">
            </div>
            </div>
            <div class="modal-buttons">
            <button class="modal-btn modal-btn-secondary" id="cancel-image">取消</button>
            <button class="modal-btn modal-btn-primary" id="send-image" disabled>发送</button>
            </div>
            </div>
            `;

                document.body.appendChild(modal);


                setTimeout(() => {
                    modal.style.opacity = '1';
                    const content = modal.querySelector('.modal-content');
                    content.style.opacity = '1';
                    content.style.transform = 'translateY(0)';
                }, 10);

                const fileInput = document.getElementById('image-file-input');
                const urlInput = document.getElementById('image-url-input');
                const uploadBtn = document.getElementById('upload-image-file-btn');
                const pasteUrlBtn = document.getElementById('paste-image-url-btn');
                const previewDiv = document.getElementById('image-preview');
                const previewImg = document.getElementById('preview-chat-image');
                const sendBtn = document.getElementById('send-image');
                const cancelBtn = document.getElementById('cancel-image');
                const uploadModeBtns = document.querySelectorAll('.upload-mode-btn');

                let currentImageData = null;


                function switchUploadMode(isFileMode) {
                    uploadModeBtns.forEach(btn => btn.classList.remove('active'));
                    if (isFileMode) {
                        uploadBtn.classList.add('active');
                        fileInput.style.display = 'block';
                        urlInput.style.display = 'none';
                    } else {
                        pasteUrlBtn.classList.add('active');
                        fileInput.style.display = 'none';
                        urlInput.style.display = 'block';
                        urlInput.focus();
                    }

                    previewDiv.style.display = 'none';
                    sendBtn.disabled = true;
                    currentImageData = null;
                }


                uploadBtn.addEventListener('click', () => switchUploadMode(true));


                pasteUrlBtn.addEventListener('click', () => switchUploadMode(false));


                fileInput.addEventListener('change', function(e) {
                    const file = e.target.files[0];
                    if (file) {
                        if (file.size > MAX_IMAGE_SIZE) {
                            showNotification('图片大小不能超过50MB', 'error');
                            return;
                        }
                        showNotification('正在优化图片...', 'info', 1500);
                        optimizeImage(file).then(optimizedData => {
                            currentImageData = optimizedData;
                            previewImg.src = currentImageData;
                            previewDiv.style.display = 'block';
                            sendBtn.disabled = false;
                        }).catch(() => {
                            showNotification('图片处理失败', 'error');
                        });
                    }
                });


                urlInput.addEventListener('input',
                    function() {
                        const url = urlInput.value.trim();
                        if (url) {

                            if (/^(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp|bmp))$/i.test(url)) {
                                previewImg.src = url;
                                previewDiv.style.display = 'block';
                                currentImageData = url;
                                sendBtn.disabled = false;


                                const img = new Image();
                                img.onload = function() {

                                    previewImg.src = url;
                                    showNotification('图片URL有效', 'success', 1000);
                                };
                                img.onerror = function() {
                                    showNotification('图片URL无效或无法访问', 'error');
                                    sendBtn.disabled = true;
                                    previewDiv.style.display = 'none';
                                };
                                img.src = url;
                            } else {
                                sendBtn.disabled = true;
                                previewDiv.style.display = 'none';
                            }
                        } else {
                            sendBtn.disabled = true;
                            previewDiv.style.display = 'none';
                        }
                    });


                sendBtn.addEventListener('click',
                    () => {
                        if (currentImageData) {
                            if (window.XavierConversations?.sendFromComposer(
                                {sender: 'user', text: '', image: currentImageData, status: 'sent'}, conversationId
                            )) {
                                closeModal();
                                return;
                            }

                            const message = addMessage({
                                id: Date.now(),
                                sender: 'user',
                                text: '',
                                timestamp: new Date(),
                                image: currentImageData,
                                status: 'sent',
                                favorited: false,
                                note: null,
                                replyTo: currentReplyTo,
                                type: 'normal'
                            });
                            playSound('send');
                            currentReplyTo = null;
                            updateReplyPreview();
                            if (message.chatBlockTipId) {
                                closeModal();
                                return;
                            }
                            const delayRange = settings.replyDelayMax - settings.replyDelayMin;
                            const randomDelay = settings.replyDelayMin + Math.random() * delayRange;
                            setTimeout(simulateReply, randomDelay);


                            closeModal();
                        }
                    });


                cancelBtn.addEventListener('click',
                    closeModal);


                function closeModal() {
                    modal.style.opacity = '0';
                    const content = modal.querySelector('.modal-content');
                    content.style.opacity = '0';
                    content.style.transform = 'translateY(20px)';
                    setTimeout(() => {
                        if (modal.parentNode) {
                            modal.parentNode.removeChild(modal);
                        }
                    },
                        300);
                }


                modal.addEventListener('click',
                    (e) => {
                        if (e.target === modal) {
                            closeModal();
                        }
                    });


                modal.querySelector('.modal-content').addEventListener('click',
                    (e) => {
                        e.stopPropagation();
                    });


                const handleEscKey = (e) => {
                    if (e.key === 'Escape') {
                        closeModal();
                        document.removeEventListener('keydown', handleEscKey);
                    }
                };
                document.addEventListener('keydown', handleEscKey);


                modal.addEventListener('close', () => {
                    document.removeEventListener('keydown', handleEscKey);
                });
            });


            DOMElements.imageInput.addEventListener('change', () => {
                if (DOMElements.imageInput.files[0]) {
                    if (isBatchMode) {
                        showNotification('批量模式不支持图片', 'warning');
                        DOMElements.imageInput.value = '';
                    } else {
                        sendMessage();
                    }
                }
            });

            // ========== 二级菜单：继续回复 / 打断回复 ==========
            const continueBtn = document.getElementById('continue-btn');
            const continueSubBtns = document.getElementById('continue-sub-btns');
            const continueReplyBtn = document.getElementById('continue-reply-btn');
            const shutUpBtn = document.getElementById('shutUpBtn');

            if (continueBtn) {
                continueBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (window.ChatBlock.activeBlocked()) return;
                    const isActive = continueSubBtns.classList.contains('active');
                    // 关闭其他弹出层
                    document.querySelectorAll('.continue-sub-btns.active').forEach(el => {
                        if (el !== continueSubBtns) el.classList.remove('active');
                    });
                    if (isActive) {
                        continueSubBtns.classList.remove('active');
                    } else {
                        continueSubBtns.classList.add('active');
                    }
                });
            }

            if (continueReplyBtn) {
                continueReplyBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    continueSubBtns.classList.remove('active');
                    if (window.ChatBlock.activeBlocked()) return;
                    simulateReply();               // 继续回复功能
                });
            }

            if (shutUpBtn) {
                shutUpBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    continueSubBtns.classList.remove('active');
                    if (window.ChatBlock.activeBlocked()) return;
                    if (typeof window.cancelPartnerReply === 'function') {
                        window.cancelPartnerReply();
                        showNotification('已打断对方回复', 'success', 1500);
                    } else {
                        // 备用打断逻辑
                        if (window._pendingReplyTimer) {
                            clearTimeout(window._pendingReplyTimer);
                            window._pendingReplyTimer = null;
                        }
                        const tiWrapper = document.getElementById('typing-indicator-wrapper');
                        if (tiWrapper) tiWrapper.style.display = 'none';
                        showNotification('已打断对方回复', 'success', 1500);
                    }
                });
            }

            // 点击页面其他区域关闭菜单
            document.addEventListener('click', (e) => {
                if (continueSubBtns && !continueSubBtns.contains(e.target) && !continueBtn.contains(e.target)) {
                    continueSubBtns.classList.remove('active');
                }
            });
            DOMElements.batchBtn.addEventListener('click', toggleBatchMode);
        }



function initStickerUploadListeners() {
    // 通用处理：target = 'my' 或 'partner'
    async function handleFiles(files, target) {
        if (!files || !files.length) return;

        let added;
        try {
            added = await window.StickerAssets.addFiles(Array.from(files), target);
        } catch (err) {
            console.error('保存失败:', err);
            if (typeof showNotification === 'function')
                showNotification('保存失败，存储可能已满', 'error');
            return;
        }

        if (added > 0) {
            if (typeof showNotification === 'function')
                showNotification(`已添加 ${added} 个${target === 'partner' ? '对方' : ''}表情`, 'success');
            if (typeof renderComboMenu === 'function') renderComboMenu();
            if (typeof renderReplyLibrary === 'function') renderReplyLibrary();
        }
    }

    // ★ 快速上传 = 我的表情
    const quick = document.getElementById('my-sticker-quick-upload');
    if (quick && !quick._bound) {
        quick._bound = true;
        quick.addEventListener('change', async e => {
            await handleFiles(e.target.files, 'my');
            e.target.value = '';
        });
        console.log('✅ 我的表情上传已绑定');
    }

    // ★ 管理上传 = 对方表情
    const manage = document.getElementById('sticker-file-input');
    if (manage && !manage._bound) {
        manage._bound = true;
        manage.addEventListener('change', async e => {
            await handleFiles(e.target.files, 'partner');
            e.target.value = '';
        });
        console.log('✅ 对方表情上传已绑定');
    }
}
