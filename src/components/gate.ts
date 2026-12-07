import confetti from 'canvas-confetti';
import type { SpaceConfig } from '../types/space';

export function renderGate(
    root: HTMLElement,
    space: SpaceConfig,
    onUnlockSuccess: () => void
) {
    const prompts = space.gate_prompts?.length
        ? space.gate_prompts
        : [
              {
                  badge: '🔒 Verification • 1 of 3',
                  question: `Hold on... are you really my ${space.pet_name}? 🤨`,
                  subtext: 'Prove it before I let you inside our space.',
                  yesLabel: "Yes, it's me!",
                  noLabel: 'Wrong person',
                  gifUrl: '/gifs/AshSnow.gif',
              },
              {
                  badge: '🔒 Verification • 2 of 3',
                  question: `Are you 100% sure you're my ${space.pet_name}? 😼`,
                  subtext: 'Make sure you are ready before entering!',
                  yesLabel: 'Yes, 100% Sure',
                  noLabel: 'Wait, let me think...',
                  gifUrl: '/gifs/are-u-sure.gif',
              },
              {
                  badge: '🔒 Verification • 3 of 3',
                  question: 'Promise me you will stay with me forever ❤️',
                  subtext: 'This is the most important promise!',
                  yesLabel: 'Yes, I Promise',
                  gifUrl: '/gifs/Hugging.gif',
              },
          ];

    root.innerHTML = `
        <div class="container">
            <div id="gate-view">
                <!-- Step 0: Name Check -->
                <div class="step active" id="step-name">
                    <span class="step-badge">🔒 Verification • 0 of ${prompts.length}</span><br>
                    <img src="/gifs/AshSnow.gif" alt="Cute Cat" class="cat-img" onerror="this.style.display='none'">
                    <h1>Name check! 🧐</h1>
                    <p class="step-subtext">Before we start, tell me your name or nickname!</p>
                    <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-bottom:10px;">
                        <input
                            type="text"
                            id="name-input"
                            placeholder="Type your Name/Nickname..."
                            autocomplete="off"
                            style="padding:15px 20px; border-radius:30px; border:2px solid #ff4d6d; outline:none; font-size:1em; text-align:center;"
                        />
                        <button class="btn btn-yes" id="verify-name-btn" style="padding:12px 26px; min-width:auto;">
                            Continue ➜
                        </button>
                    </div>
                    <p id="name-error" style="color:#e11d48; font-size:0.95em; min-height:22px; font-weight:500;"></p>
                </div>

                <!-- Dynamic Verification Steps -->
                ${prompts
                    .map(
                        (p, idx) => `
                    <div class="step" id="step-prompt-${idx}">
                        <span class="step-badge">${p.badge}</span><br>
                        <img src="${p.gifUrl}" alt="Prompt" class="cat-img" onerror="this.style.display='none'">
                        <h1>${p.question}</h1>
                        <p class="step-subtext">${p.subtext}</p>
                        <div class="buttons">
                            <button class="btn btn-yes" id="yes-prompt-${idx}">${p.yesLabel}</button>${p.noLabel ? `<button class="btn btn-no" id="no-prompt-${idx}">${p.noLabel}</button>` : ''}
                        </div>
                    </div>
                `
                    )
                    .join('')}

                <!-- Verification Passed + Passcode Lock -->
                <div class="final-message" id="gate-final">
                    <img src="/gifs/kisses.gif" alt="Kisses" class="cat-img" onerror="this.style.display='none'">
                    <p>Identity verified! Welcome to our little corner, ${space.pet_name}! 🥰</p>
                    <p style="margin-top:12px;">Enter our secret passcode below to unlock our space.</p>

                    <div id="passcode-box" style="margin-top:20px;">
                        <p style="color:#9d174d; font-weight:bold; margin-bottom:10px;">
                            Hint: ${space.passcode_hint || 'Our special date or word 💕'}
                        </p>
                        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
                            <input
                                type="password"
                                id="passcode-input"
                                placeholder="Enter secret code..."
                                style="padding:12px 18px; border-radius:25px; border:2px solid #ff4d6d; outline:none; font-size:1em; text-align:center;"
                            />
                            <button class="btn btn-yes" id="unlock-hub-btn" style="padding:12px 24px; min-width:auto;">
                                Unlock 🔓
                            </button>
                        </div>
                        <p id="passcode-error" style="color:#e11d48; font-size:0.9em; margin-top:8px; min-height:20px;"></p>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Helper to switch visible step cleanly
    const showOnly = (id: string) => {
        root.querySelectorAll('.step').forEach((el) => el.classList.remove('active'));
        document.getElementById(id)?.classList.add('active');
    };

    // Step 0: Name Validation
    const nameInput = document.getElementById('name-input') as HTMLInputElement;
    const nameError = document.getElementById('name-error') as HTMLElement;
    const checkName = () => {
        const entered = nameInput.value.trim().toLowerCase();
        const validNames = (space.accepted_names || []).map((n) => n.trim().toLowerCase());

        if (!entered) {
            nameError.textContent = 'Please type your name first! 🥺';
            return;
        }
        if (validNames.length > 0 && !validNames.includes(entered)) {
            nameError.textContent = 'Hmm, that name is not on the VIP list! Try your nickname 🧐';
            nameInput.classList.add('shake');
            setTimeout(() => nameInput.classList.remove('shake'), 350);
            return;
        }
        nameError.textContent = '';
        showOnly('step-prompt-0');
    };

    document.getElementById('verify-name-btn')?.addEventListener('click', checkName);
    nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') checkName();
    });

    // Wire up each dynamic prompt's Yes & shrinking No buttons
    prompts.forEach((_, idx) => {
        const yesBtn = document.getElementById(`yes-prompt-${idx}`) as HTMLButtonElement;
        const noBtn = document.getElementById(`no-prompt-${idx}`) as HTMLButtonElement | null;
        let noClicks = 0;

        noBtn?.addEventListener('click', () => {
            noClicks++;
            const scale = Math.max(0.35, 1 - noClicks * 0.18);
            noBtn.style.transform = `scale(${scale})`;
            yesBtn.style.fontSize = `${1.2 + noClicks * 0.14}em`;
            yesBtn.style.padding = `${15 + noClicks * 3}px ${40 + noClicks * 6}px`;
        });

        yesBtn.addEventListener('click', () => {
            if (idx + 1 < prompts.length) {
                showOnly(`step-prompt-${idx + 1}`);
            } else {
                root.querySelectorAll('.step').forEach((el) => el.classList.remove('active'));
                const finalEl = document.getElementById('gate-final') as HTMLElement;
                finalEl.style.display = 'block';
                confetti({ particleCount: 90, spread: 70 });
            }
        });
    });

    // Final Passcode Verification
    const passInput = document.getElementById('passcode-input') as HTMLInputElement;
    const passError = document.getElementById('passcode-error') as HTMLElement;
    const verifyPasscode = () => {
        const entered = passInput.value.trim().toLowerCase();
        const expected = (space.passcode_hash || '').trim().toLowerCase();

        if (entered !== expected) {
            passError.textContent = 'Wrong secret code! Check the hint and try again 💔';
            passInput.classList.add('shake');
            setTimeout(() => passInput.classList.remove('shake'), 350);
            return;
        }

        localStorage.setItem(`fyp_unlocked_${space.slug}`, 'true');
        confetti({ particleCount: 120, spread: 80 });
        onUnlockSuccess();
    };

    document.getElementById('unlock-hub-btn')?.addEventListener('click', verifyPasscode);
    passInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') verifyPasscode();
    });
}