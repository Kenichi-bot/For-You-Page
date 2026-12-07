import confetti from 'canvas-confetti';
import type { User } from '@supabase/supabase-js';
import type { SpaceConfig } from '../types/space';
import { getMySpace, supabase, uploadMemoryPhoto, upsertSpace } from '../lib/supabase';
import { renderHub } from './hub';

function createDefaultSpace(user: User): SpaceConfig {
    const baseSlug = (user.email?.split('@')[0] || 'us')
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-');

    return {
        owner_id: user.id,
        slug: `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`,
        pet_name: 'Love',
        anniversary_date: new Date().toISOString().slice(0, 16),
        accepted_names: ['Love', 'Babe'],
        passcode_hash: '143',
        passcode_hint: 'Three magic numbers 💕',
        gate_prompts: [
            {
                badge: '🔒 Verification • 1 of 3',
                question: 'Hold on... are you really my Love? 🤨',
                subtext: 'Prove it before I let you inside our space.',
                yesLabel: "Yes, it's me!",
                noLabel: 'Wrong person',
                gifUrl: '/gifs/AshSnow.gif',
            },
            {
                badge: '🔒 Verification • 2 of 3',
                question: 'Are you 100% sure you are ready? 😼',
                subtext: 'No turning back once you enter!',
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
        ],
        reasons: [
            'You make even ordinary days feel like my favorite memory.',
            'Your laugh instantly fixes my worst mood.',
            'Even if things get tough, I will always choose you.',
        ],
        timeline: [
            {
                date: 'Day One',
                title: 'Where It All Started ✨',
                story: 'The day everything changed and you became my favorite notification.',
                imageUrl: '',
                caption: 'Our beginning 📸',
            },
        ],
        letters: [
            {
                id: 'miss-me',
                label: 'Open when you miss me 🥺',
                title: 'Whenever We Are Apart...',
                body: 'Close your eyes for a second and remember you are always on my mind. I love you endlessly!',
                imageUrl: '',
                caption: 'Thinking of you 💭',
            },
            {
                id: 'stressed',
                label: 'Open when you are stressed 🫂',
                title: 'Take a Deep Breath, My Love',
                body: 'You do not have to carry everything alone. Drink some water and rest—I am always in your corner.',
                imageUrl: '',
                caption: 'Always here for you 🤍',
            },
        ],
        date_ideas: [
            'Late-night street food & drive 🌙',
            'Cozy movie marathon with snacks 🎬',
            'Sunset coffee & long walk ☕',
            'Cook dinner together at home 🍝',
        ],
        coupons: [
            { id: 'c1', title: '🎟️ Unlimited Back Rubs', desc: 'Redeemable anytime, zero expiration.' },
            { id: 'c2', title: '🍔 Craving Delivery Pass', desc: 'Your favorite meal delivered on demand.' },
            { id: 'c3', title: '🎬 Movie Pick Veto', desc: 'You pick the movie tonight, no complaints.' },
        ],
    };
}

export async function renderStudio(root: HTMLElement) {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user ?? null;

    if (!user) {
        renderAuthScreen(root);
        return;
    }

    const existing = await getMySpace(user.id);
    const draft: SpaceConfig = existing ?? createDefaultSpace(user);
    renderDashboard(root, user, draft);
}

function renderAuthScreen(root: HTMLElement) {
    root.innerHTML = `
        <div class="container">
            <div id="gate-view" style="max-width:440px;">
                <span class="step-badge">✨ For You Page • Creator Studio</span>
                <h1 style="font-size:1.9em; margin-bottom:8px;">Build Your Couple Space 💖</h1>
                <p class="step-subtext" style="margin-bottom:20px;">
                    Create a private, passcode-locked world with memories, letters, a shared calendar & love coupons.
                </p>

                <div style="display:flex; flex-direction:column; gap:10px; text-align:left;">
                    <input type="email" id="auth-email" placeholder="Your Email" class="studio-input" />
                    <input type="password" id="auth-password" placeholder="Password (min 6 chars)" class="studio-input" />
                    <div style="display:flex; gap:10px; margin-top:6px;">
                        <button id="btn-signin" class="btn btn-yes" style="flex:1; padding:12px; font-size:1em; margin:0;">Sign In</button>
                        <button id="btn-signup" class="btn btn-no" style="flex:1; padding:12px; font-size:1em; margin:0;">Sign Up</button>
                    </div>
                </div>
                <p id="auth-msg" style="color:#e11d48; font-size:0.9em; margin-top:12px; min-height:20px;"></p>
            </div>
        </div>
    `;

    const emailEl = document.getElementById('auth-email') as HTMLInputElement;
    const passEl = document.getElementById('auth-password') as HTMLInputElement;
    const msgEl = document.getElementById('auth-msg')!;

    document.getElementById('btn-signin')?.addEventListener('click', async () => {
        msgEl.textContent = 'Signing in...';
        const { error } = await supabase.auth.signInWithPassword({
            email: emailEl.value.trim(),
            password: passEl.value,
        });
        if (error) {
            msgEl.textContent = error.message;
        } else {
            renderStudio(root);
        }
    });

    document.getElementById('btn-signup')?.addEventListener('click', async () => {
        msgEl.textContent = 'Creating account...';
        const { data, error } = await supabase.auth.signUp({
            email: emailEl.value.trim(),
            password: passEl.value,
        });
        if (error) {
            msgEl.textContent = error.message;
        } else if (!data.session) {
            msgEl.style.color = '#059669';
            msgEl.textContent = 'Check your email to confirm your account, then sign in!';
        } else {
            renderStudio(root);
        }
    });
}

function renderDashboard(root: HTMLElement, user: User, space: SpaceConfig) {
    const shareUrl = `${window.location.origin}/c/${space.slug}`;

    root.innerHTML = `
        <div class="studio-layout">
            <!-- Left Panel: Form Customizer -->
            <section class="studio-editor glass-card">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
                    <h2 style="color:#ff4d6d; font-size:1.4em;">For You Page Studio ✨</h2>
                    <button id="btn-signout" class="mini-btn">Sign Out</button>
                </div>

                <!-- Shareable Link Banner -->
                <div style="background:#fff0f5; border:1px solid #fbcfe8; padding:12px; border-radius:14px; margin-bottom:16px;">
                    <small style="color:#9d174d; font-weight:bold;">Your Partner's Private Link:</small>
                    <div style="display:flex; gap:8px; margin-top:6px; align-items:center;">
                        <input type="text" id="share-link-box" readonly value="${shareUrl}" class="studio-input" style="font-size:0.85em; padding:8px 12px;" />
                        <button id="btn-copy-link" class="mini-btn" style="background:#ff4d6d; color:white; white-space:nowrap;">Copy Link</button>
                        <a id="btn-open-live" href="/c/${space.slug}" target="_blank" class="mini-btn" style="text-decoration:none; white-space:nowrap;">Open ↗</a>
                    </div>
                </div>

                <!-- Section 1: Identity & Security Gate -->
                <div class="studio-section">
                    <h4>1. Space Link & Security Gate 🔐</h4>
                    <label class="studio-label">Custom URL Slug (letters, numbers, hyphens)</label>
                    <input type="text" id="ed-slug" value="${space.slug}" class="studio-input" />

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="studio-label">Partner Pet Name</label>
                            <input type="text" id="ed-petname" value="${space.pet_name}" class="studio-input" />
                        </div>
                        <div>
                            <label class="studio-label">Anniversary Date & Time</label>
                            <input type="datetime-local" id="ed-anniv" value="${space.anniversary_date.slice(0, 16)}" class="studio-input" />
                        </div>
                    </div>

                    <label class="studio-label">Accepted Partner Names (comma-separated)</label>
                    <input type="text" id="ed-names" value="${space.accepted_names.join(', ')}" class="studio-input" />

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="studio-label">Secret Passcode</label>
                            <input type="text" id="ed-passcode" value="${space.passcode_hash}" class="studio-input" />
                        </div>
                        <div>
                            <label class="studio-label">Passcode Hint</label>
                            <input type="text" id="ed-hint" value="${space.passcode_hint}" class="studio-input" />
                        </div>
                    </div>
                </div>

                <!-- Section 2: Timeline Chapters & Polaroid Uploads -->
                <div class="studio-section">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <h4>2. Our Chapters & Polaroids 📖</h4>
                        <button id="btn-add-chapter" class="mini-btn">+ Add Chapter</button>
                    </div>
                    <div id="chapters-editor-list" style="display:flex; flex-direction:column; gap:10px; margin-top:8px;"></div>
                </div>

                <!-- Section 3: Open When Letters -->
                <div class="studio-section">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <h4>3. "Open When..." Letters 💌</h4>
                        <button id="btn-add-letter" class="mini-btn">+ Add Letter</button>
                    </div>
                    <div id="letters-editor-list" style="display:flex; flex-direction:column; gap:10px; margin-top:8px;"></div>
                </div>

                <!-- Section 4: Reasons, Date Ideas & Coupons -->
                <div class="studio-section">
                    <h4>4. Reasons, Date Ideas & Coupons 💖</h4>
                    <label class="studio-label">Reasons I Love You (one per line)</label>
                    <textarea id="ed-reasons" rows="3" class="studio-input">${space.reasons.join('\n')}</textarea>

                    <label class="studio-label">Date Spinner Ideas (one per line)</label>
                    <textarea id="ed-dates" rows="3" class="studio-input">${space.date_ideas.join('\n')}</textarea>

                    <label class="studio-label">Love Coupons (Title | Description — one per line)</label>
                    <textarea id="ed-coupons" rows="3" class="studio-input">${space.coupons.map((c) => `${c.title} | ${c.desc}`).join('\n')}</textarea>
                </div>

                <div style="position:sticky; bottom:0; background:rgba(255,255,255,0.92); padding-top:10px; display:flex; gap:10px; align-items:center;">
                    <button id="btn-save-space" class="btn btn-yes" style="flex:1; margin:0; padding:12px; font-size:1em;">
                        Save & Publish Space 🚀
                    </button>
                    <span id="save-status" style="font-size:0.88em; font-weight:bold; color:#059669;"></span>
                </div>
            </section>

            <!-- Right Panel: Live Hub Preview -->
            <section class="studio-preview">
                <div style="text-align:center; margin-bottom:8px;">
                    <span class="step-badge" style="margin:0;">👀 Live Couple's Hub Preview</span>
                </div>
                <div id="live-hub-preview"></div>
            </section>
        </div>
    `;

    const previewContainer = document.getElementById('live-hub-preview') as HTMLElement;
    const refreshPreview = () => {
        renderHub(previewContainer, space, () => alert('In live mode, this replays the 4-step Security Gate!'), true);
    };

    // Render Chapter Editors with Image Upload
    const renderChapterFields = () => {
        const list = document.getElementById('chapters-editor-list')!;
        list.innerHTML = space.timeline
            .map(
                (ch, i) => `
            <div class="studio-subcard">
                <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                    <strong style="font-size:0.88em; color:#9d174d;">Chapter #${i + 1}</strong>
                    <button class="mini-btn" data-del-ch="${i}" style="padding:2px 8px; font-size:0.78em;">Remove</button>
                </div>
                <div style="display:grid; grid-template-columns:1fr 2fr; gap:6px;">
                    <input type="text" data-ch-date="${i}" value="${ch.date}" placeholder="Date label" class="studio-input" />
                    <input type="text" data-ch-title="${i}" value="${ch.title}" placeholder="Chapter title" class="studio-input" />
                </div>
                <textarea data-ch-story="${i}" rows="2" placeholder="Memory story..." class="studio-input">${ch.story}</textarea>
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                    <input type="text" data-ch-caption="${i}" value="${ch.caption}" placeholder="Polaroid caption" class="studio-input" style="flex:1;" />
                    <label class="mini-btn" style="cursor:pointer; font-size:0.8em;">
                        📷 Upload Photo
                        <input type="file" accept="image/*" data-ch-file="${i}" style="display:none;" />
                    </label>
                </div>
            </div>
        `
            )
            .join('');

        list.querySelectorAll<HTMLButtonElement>('[data-del-ch]').forEach((btn) => {
            btn.addEventListener('click', () => {
                space.timeline.splice(Number(btn.dataset.delCh), 1);
                renderChapterFields();
                refreshPreview();
            });
        });

        list.querySelectorAll<HTMLInputElement>('[data-ch-file]').forEach((input) => {
            input.addEventListener('change', async () => {
                const file = input.files?.[0];
                if (!file) return;
                const idx = Number(input.dataset.chFile);
                const status = document.getElementById('save-status')!;
                status.textContent = 'Uploading photo...';
                try {
                    const url = await uploadMemoryPhoto(user.id, file);
                    space.timeline[idx].imageUrl = url;
                    status.textContent = 'Photo uploaded! ✓';
                    refreshPreview();
                } catch (err) {
                    status.textContent = 'Upload failed';
                }
            });
        });
    };

    // Render Letter Editors
    const renderLetterFields = () => {
        const list = document.getElementById('letters-editor-list')!;
        list.innerHTML = space.letters
            .map(
                (lt, i) => `
            <div class="studio-subcard">
                <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                    <strong style="font-size:0.88em; color:#9d174d;">Envelope #${i + 1}</strong>
                    <button class="mini-btn" data-del-lt="${i}" style="padding:2px 8px; font-size:0.78em;">Remove</button>
                </div>
                <input type="text" data-lt-label="${i}" value="${lt.label}" placeholder="Envelope label (e.g. Open when you miss me)" class="studio-input" />
                <input type="text" data-lt-title="${i}" value="${lt.title}" placeholder="Letter heading" class="studio-input" />
                <textarea data-lt-body="${i}" rows="2" placeholder="Letter message..." class="studio-input">${lt.body}</textarea>
            </div>
        `
            )
            .join('');

        list.querySelectorAll<HTMLButtonElement>('[data-del-lt]').forEach((btn) => {
            btn.addEventListener('click', () => {
                space.letters.splice(Number(btn.dataset.delLt), 1);
                renderLetterFields();
                refreshPreview();
            });
        });
    };

    // Sync all form inputs back into `space` object
    const syncFormToState = () => {
        space.slug = (document.getElementById('ed-slug') as HTMLInputElement).value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9-]/g, '-');
        space.pet_name = (document.getElementById('ed-petname') as HTMLInputElement).value.trim() || 'Love';
        space.anniversary_date = new Date((document.getElementById('ed-anniv') as HTMLInputElement).value).toISOString();
        space.accepted_names = (document.getElementById('ed-names') as HTMLInputElement).value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        space.passcode_hash = (document.getElementById('ed-passcode') as HTMLInputElement).value.trim() || '143';
        space.passcode_hint = (document.getElementById('ed-hint') as HTMLInputElement).value.trim();

        space.timeline.forEach((ch, i) => {
            ch.date = (document.querySelector(`[data-ch-date="${i}"]`) as HTMLInputElement)?.value || '';
            ch.title = (document.querySelector(`[data-ch-title="${i}"]`) as HTMLInputElement)?.value || '';
            ch.story = (document.querySelector(`[data-ch-story="${i}"]`) as HTMLTextAreaElement)?.value || '';
            ch.caption = (document.querySelector(`[data-ch-caption="${i}"]`) as HTMLInputElement)?.value || '';
        });

        space.letters.forEach((lt, i) => {
            lt.label = (document.querySelector(`[data-lt-label="${i}"]`) as HTMLInputElement)?.value || '';
            lt.title = (document.querySelector(`[data-lt-title="${i}"]`) as HTMLInputElement)?.value || '';
            lt.body = (document.querySelector(`[data-lt-body="${i}"]`) as HTMLTextAreaElement)?.value || '';
        });

        space.reasons = (document.getElementById('ed-reasons') as HTMLTextAreaElement).value
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
        space.date_ideas = (document.getElementById('ed-dates') as HTMLTextAreaElement).value
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
        space.coupons = (document.getElementById('ed-coupons') as HTMLTextAreaElement).value
            .split('\n')
            .map((line, idx) => {
                const [title, desc] = line.split('|').map((s) => s.trim());
                return title ? { id: `c-${idx + 1}`, title, desc: desc || 'Redeemable anytime!' } : null;
            })
            .filter((x): x is { id: string; title: string; desc: string } => x !== null);
    };

    document.getElementById('btn-add-chapter')?.addEventListener('click', () => {
        syncFormToState();
        space.timeline.push({
            date: 'New Date',
            title: 'Another Favorite Memory ✨',
            story: 'Write what made this moment unforgettable...',
            imageUrl: '',
            caption: 'Sweet memory 📸',
        });
        renderChapterFields();
        refreshPreview();
    });

    document.getElementById('btn-add-letter')?.addEventListener('click', () => {
        syncFormToState();
        space.letters.push({
            id: `letter-${Date.now()}`,
            label: 'Open when you need a smile 😊',
            title: 'Just Because I Love You',
            body: 'Write your heartfelt note here...',
            imageUrl: '',
            caption: 'Always yours ❤️',
        });
        renderLetterFields();
        refreshPreview();
    });

    document.getElementById('btn-save-space')?.addEventListener('click', async () => {
        const status = document.getElementById('save-status')!;
        syncFormToState();
        status.style.color = '#9d174d';
        status.textContent = 'Saving...';

        try {
            const saved = await upsertSpace({ ...space, owner_id: user.id });
            space.id = saved.id;
            const updatedUrl = `${window.location.origin}/c/${space.slug}`;
            (document.getElementById('share-link-box') as HTMLInputElement).value = updatedUrl;
            (document.getElementById('btn-open-live') as HTMLAnchorElement).href = `/c/${space.slug}`;
            status.style.color = '#059669';
            status.textContent = 'Published! ✓';
            confetti({ particleCount: 70, spread: 65 });
            refreshPreview();
        } catch (err: any) {
            status.style.color = '#e11d48';
            status.textContent = err?.message || 'Error saving (slug may be taken)';
        }
    });

    document.getElementById('btn-copy-link')?.addEventListener('click', () => {
        const box = document.getElementById('share-link-box') as HTMLInputElement;
        navigator.clipboard.writeText(box.value);
        const btn = document.getElementById('btn-copy-link')!;
        btn.textContent = 'Copied! ✓';
        setTimeout(() => (btn.textContent = 'Copy Link'), 2000);
    });

    document.getElementById('btn-signout')?.addEventListener('click', async () => {
        await supabase.auth.signOut();
        renderStudio(root);
    });

    renderChapterFields();
    renderLetterFields();
    refreshPreview();
}