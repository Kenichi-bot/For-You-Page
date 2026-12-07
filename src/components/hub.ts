import confetti from 'canvas-confetti';
import type { SpaceConfig, SpaceEvent } from '../types/space';
import {
    addSpaceEvent,
    deleteSpaceEvent,
    getRedeemedCoupons,
    getSpaceEvents,
    redeemCoupon,
} from '../lib/supabase';

let counterInterval: number | null = null;
let lastReasonIndex = -1;

export async function renderHub(
    root: HTMLElement,
    space: SpaceConfig,
    onReplayIntro: () => void,
    isPreview = false
) {
    let events: SpaceEvent[] = space.id && !isPreview ? await getSpaceEvents(space.id) : [];
    let redeemedIds: string[] = space.id && !isPreview ? await getRedeemedCoupons(space.id) : [];

    root.innerHTML = `
        <div class="container no-float">
            <div id="hub-view">
                <header class="hub-header">
                    <h2>Our Little Corner ❤️</h2>
                    <div style="display:flex; gap:8px;">
                        ${
                            !isPreview
                                ? `<a href="/" class="mini-btn" style="text-decoration:none;">✨ Create Yours</a>`
                                : ''
                        }
                        <button id="replay-intro-btn" class="mini-btn">↺ Replay Intro</button>
                    </div>
                </header>

                <nav class="hub-tabs">
                    <button class="tab-btn active" data-tab="timeline">⏳ Us & Timeline</button>
                    <button class="tab-btn" data-tab="letters">💌 Open When...</button>
                    <button class="tab-btn" data-tab="dates">🎡 Date Picker</button>
                    <button class="tab-btn" data-tab="coupons">🎟️ Love Coupons</button>
                </nav>

                <main id="hub-content" class="glass-card"></main>
            </div>
        </div>
    `;

    const contentEl = document.getElementById('hub-content') as HTMLElement;
    const tabButtons = root.querySelectorAll<HTMLButtonElement>('.tab-btn');

    const switchTab = (tab: string) => {
        if (counterInterval) clearInterval(counterInterval);
        if (tab === 'timeline') renderTimeline(contentEl, space);
        else if (tab === 'letters') renderLetters(contentEl, space);
        else if (tab === 'dates') {
            renderDates(contentEl, space, events, async (newEv) => {
                if (space.id && !isPreview) {
                    const saved = await addSpaceEvent({ ...newEv, space_id: space.id });
                    if (saved) events.push(saved);
                } else {
                    events.push({ ...newEv, id: `local-${Date.now()}` });
                }
            }, async (delId) => {
                if (space.id && !isPreview) await deleteSpaceEvent(delId);
                events = events.filter((e) => e.id !== delId);
            });
        } else if (tab === 'coupons') {
            renderCoupons(contentEl, space, redeemedIds, async (couponId) => {
                if (!redeemedIds.includes(couponId)) {
                    redeemedIds.push(couponId);
                    if (space.id && !isPreview) await redeemCoupon(space.id, couponId);
                }
            });
        }
    };

    tabButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            tabButtons.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            switchTab(btn.dataset.tab || 'timeline');
        });
    });

    document.getElementById('replay-intro-btn')?.addEventListener('click', () => {
        localStorage.removeItem(`fyp_unlocked_${space.slug}`);
        onReplayIntro();
    });

    switchTab('timeline');
}

function renderTimeline(container: HTMLElement, space: SpaceConfig) {
    const reasons = space.reasons?.length ? space.reasons : ['You make every ordinary day feel special.'];
    const chapters = space.timeline || [];

    container.innerHTML = `
        <h3 style="text-align:center; color:#ff4d6d;">Time Loving You, ${space.pet_name} ⏳</h3>
        <div class="counter-grid">
            <div class="counter-box"><span id="cnt-days">0</span>Days</div>
            <div class="counter-box"><span id="cnt-hours">0</span>Hours</div>
            <div class="counter-box"><span id="cnt-mins">0</span>Mins</div>
            <div class="counter-box"><span id="cnt-secs">0</span>Secs</div>
        </div>

        <h3 style="margin-bottom:14px; color:#9d174d;">Our Chapters 📖</h3>
        <div>
            ${chapters
                .map(
                    (m) => `
                <div class="timeline-item">
                    <div class="timeline-item-text">
                        <small style="color:#ff4d6d; font-weight:bold;">${m.date}</small>
                        <h4>${m.title}</h4>
                        <p style="margin-top:4px; line-height:1.5;">${m.story}</p>
                    </div>
                    <div class="memory-photo-frame">
                        ${
                            m.imageUrl
                                ? `<img src="${m.imageUrl}" alt="${m.title}" loading="lazy" />`
                                : `<div class="memory-placeholder"><span style="font-size:1.4em;">📷</span><span>Memory Photo</span></div>`
                        }
                        ${m.caption ? `<span class="memory-caption">${m.caption}</span>` : ''}
                    </div>
                </div>
            `
                )
                .join('')}
        </div>

        <div style="background:#fff0f5; border:1px solid #fbcfe8; border-radius:18px; padding:18px; margin-top:24px; text-align:center;">
            <small style="color:#9d174d; font-weight:bold; letter-spacing:0.5px;">✨ REASON I LOVE YOU ✨</small>
            <p id="reason-text" style="font-size:1.1em; font-weight:600; color:#4a044e; margin:12px 0; min-height:48px; display:flex; align-items:center; justify-content:center; transition:opacity 0.15s ease;">
                "${reasons[0]}"
            </p>
            <button id="next-reason-btn" class="mini-btn" style="background:#ff4d6d; color:white; padding:8px 18px;">
                Another Reason 💖
            </button>
        </div>
    `;

    const start = new Date(space.anniversary_date).getTime();
    const updateClock = () => {
        const diff = Math.max(0, Date.now() - start);
        const daysEl = document.getElementById('cnt-days');
        if (!daysEl) return;
        daysEl.textContent = String(Math.floor(diff / (1000 * 60 * 60 * 24)));
        document.getElementById('cnt-hours')!.textContent = String(Math.floor((diff / (1000 * 60 * 60)) % 24));
        document.getElementById('cnt-mins')!.textContent = String(Math.floor((diff / (1000 * 60)) % 60));
        document.getElementById('cnt-secs')!.textContent = String(Math.floor((diff / 1000) % 60));
    };
    updateClock();
    counterInterval = window.setInterval(updateClock, 1000);

    lastReasonIndex = 0;
    document.getElementById('next-reason-btn')?.addEventListener('click', () => {
        let nextIdx = Math.floor(Math.random() * reasons.length);
        if (reasons.length > 1 && nextIdx === lastReasonIndex) {
            nextIdx = (nextIdx + 1) % reasons.length;
        }
        lastReasonIndex = nextIdx;
        const reasonEl = document.getElementById('reason-text') as HTMLElement;
        reasonEl.style.opacity = '0';
        setTimeout(() => {
            reasonEl.textContent = `"${reasons[nextIdx]}"`;
            reasonEl.style.opacity = '1';
        }, 150);
        confetti({ particleCount: 25, spread: 45, origin: { y: 0.7 } });
    });
}

function renderLetters(container: HTMLElement, space: SpaceConfig) {
    const letters = space.letters || [];
    container.innerHTML = `
        <h3 style="margin-bottom:14px; color:#ff4d6d;">Tap an Envelope to Open 💌</h3>
        <div class="card-grid">
            ${letters
                .map(
                    (l) => `
                <div class="interactive-item" data-letter-id="${l.id}">
                    <strong>✉️ ${l.label}</strong>
                </div>
            `
                )
                .join('')}
        </div>
        <div id="letter-reader" class="letter-reader-box">
            <div class="letter-reader-content">
                <div class="letter-reader-text">
                    <h4 id="letter-title" style="color:#ff4d6d; margin-bottom:8px;"></h4>
                    <p id="letter-body" style="line-height:1.6; font-size:1em;"></p>
                </div>
                <div class="memory-photo-frame" id="letter-photo-slot"></div>
            </div>
        </div>
    `;

    container.querySelectorAll<HTMLElement>('[data-letter-id]').forEach((card) => {
        card.addEventListener('click', () => {
            const letter = letters.find((l) => l.id === card.dataset.letterId);
            if (!letter) return;
            document.getElementById('letter-title')!.textContent = letter.title;
            document.getElementById('letter-body')!.textContent = letter.body;
            document.getElementById('letter-photo-slot')!.innerHTML = `
                ${
                    letter.imageUrl
                        ? `<img src="${letter.imageUrl}" alt="${letter.title}" loading="lazy" />`
                        : `<div class="memory-placeholder"><span style="font-size:1.4em;">📷</span><span>Letter Photo</span></div>`
                }
                ${letter.caption ? `<span class="memory-caption">${letter.caption}</span>` : ''}
            `;
            document.getElementById('letter-reader')!.style.display = 'block';
        });
    });
}

function renderDates(
    container: HTMLElement,
    space: SpaceConfig,
    events: SpaceEvent[],
    onAddEvent: (ev: SpaceEvent) => Promise<void>,
    onDeleteEvent: (id: string) => Promise<void>
) {
    let calYear = new Date().getFullYear();
    let calMonth = new Date().getMonth();
    let selectedDateStr = new Date().toISOString().split('T')[0];
    const ideas = space.date_ideas?.length ? space.date_ideas : ['Coffee & Sunset Walk ☕', 'Movie Marathon 🎬'];

    container.innerHTML = `
        <div style="text-align:center;">
            <h3 style="color:#ff4d6d; margin-bottom:8px;">Can't Decide What to Do? 🎡</h3>
            <p style="margin-bottom:14px; font-size:0.95em;">Spin for an idea, then lock it into our calendar below!</p>
            <div id="date-result" style="font-size:1.2em; font-weight:bold; min-height:56px; padding:14px; background:#fff0f5; border-radius:16px; margin-bottom:14px;">
                Tap the button below 👇
            </div>
            <button id="spin-date-btn" class="btn btn-yes" style="padding:12px 26px; font-size:1em;">Spin Date Idea ✨</button>
        </div>

        <div class="calendar-section">
            <div class="calendar-header">
                <button id="cal-prev-btn" class="mini-btn">‹ Prev</button>
                <h3 id="cal-month-label" style="color:#ff4d6d;"></h3>
                <button id="cal-next-btn" class="mini-btn">Next ›</button>
            </div>

            <div class="calendar-grid">
                <div class="calendar-weekday">Sun</div><div class="calendar-weekday">Mon</div>
                <div class="calendar-weekday">Tue</div><div class="calendar-weekday">Wed</div>
                <div class="calendar-weekday">Thu</div><div class="calendar-weekday">Fri</div>
                <div class="calendar-weekday">Sat</div>
            </div>
            <div id="cal-days-grid" class="calendar-grid"></div>

            <div style="margin-top:18px; background:rgba(255,255,255,0.65); padding:14px; border-radius:16px;">
                <strong id="selected-date-heading" style="color:#9d174d;"></strong>
                <div id="selected-date-events" style="margin-bottom:12px;"></div>

                <div style="display:flex; flex-direction:column; gap:8px;">
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <input type="text" id="new-event-input" placeholder="Title (e.g., Birthday, Beach Trip)..." style="flex:2; min-width:170px; padding:10px 14px; border-radius:20px; border:1px solid #f472b6; outline:none;" />
                        <select id="new-event-category" style="flex:1; min-width:125px; padding:10px 12px; border-radius:20px; border:1px solid #f472b6; background:white; color:#4a044e; outline:none;">
                            <option value="date">💑 Date Plan</option>
                            <option value="birthday">🎂 Birthday</option>
                            <option value="holiday">🎉 Holiday</option>
                            <option value="anniversary">❤️ Milestone</option>
                        </select>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                        <label style="font-size:0.88em; color:#9d174d; display:flex; align-items:center; gap:6px; cursor:pointer;">
                            <input type="checkbox" id="new-event-recurring" style="accent-color:#ff4d6d;" />
                            Repeat every year
                        </label>
                        <button id="add-event-btn" class="mini-btn" style="background:#ff4d6d; color:white; padding:8px 18px;">+ Save Date</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    const drawCalendar = () => {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        document.getElementById('cal-month-label')!.textContent = `${monthNames[calMonth]} ${calYear}`;

        const gridEl = document.getElementById('cal-days-grid')!;
        gridEl.innerHTML = '';

        const firstDay = new Date(calYear, calMonth, 1).getDay();
        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
        const todayStr = new Date().toISOString().split('T')[0];

        const getEventsFor = (dStr: string) =>
            events.filter((ev) => (ev.recurring ? ev.event_date.slice(5) === dStr.slice(5) : ev.event_date === dStr));

        for (let i = 0; i < firstDay; i++) {
            const blank = document.createElement('div');
            blank.className = 'calendar-day empty';
            gridEl.appendChild(blank);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const cell = document.createElement('div');
            cell.className = 'calendar-day';
            cell.textContent = String(day);
            if (dStr === todayStr) cell.classList.add('today');
            if (dStr === selectedDateStr) cell.classList.add('selected');
            if (getEventsFor(dStr).length > 0) cell.classList.add('has-event');
            cell.addEventListener('click', () => {
                selectedDateStr = dStr;
                drawCalendar();
            });
            gridEl.appendChild(cell);
        }

        document.getElementById('selected-date-heading')!.textContent = `Plans for ${selectedDateStr}:`;
        const dayEvents = getEventsFor(selectedDateStr);
        const dayEventsEl = document.getElementById('selected-date-events')!;
        dayEventsEl.innerHTML = dayEvents.length
            ? dayEvents
                  .map(
                      (ev) => `
                <div class="event-pill">
                    <span>${ev.title}</span>
                    ${ev.id ? `<button class="mini-btn" data-del-ev="${ev.id}" style="padding:2px 8px; font-size:0.8em;">✕</button>` : ''}
                </div>
            `
                  )
                  .join('')
            : `<p style="font-size:0.88em; color:#881337; margin-top:4px;">No plans set yet—spin an idea or add your own!</p>`;

        dayEventsEl.querySelectorAll<HTMLElement>('[data-del-ev]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                await onDeleteEvent(btn.dataset.delEv!);
                drawCalendar();
            });
        });
    };

    document.getElementById('spin-date-btn')?.addEventListener('click', () => {
        const resultEl = document.getElementById('date-result')!;
        let spins = 0;
        const timer = window.setInterval(() => {
            const pick = ideas[Math.floor(Math.random() * ideas.length)];
            resultEl.textContent = pick;
            spins++;
            if (spins > 12) {
                clearInterval(timer);
                (document.getElementById('new-event-input') as HTMLInputElement).value = pick;
                confetti({ particleCount: 60, spread: 60 });
            }
        }, 70);
    });

    document.getElementById('cal-prev-btn')?.addEventListener('click', () => {
        calMonth--;
        if (calMonth < 0) { calMonth = 11; calYear--; }
        drawCalendar();
    });

    document.getElementById('cal-next-btn')?.addEventListener('click', () => {
        calMonth++;
        if (calMonth > 11) { calMonth = 0; calYear++; }
        drawCalendar();
    });

    document.getElementById('add-event-btn')?.addEventListener('click', async () => {
        const input = document.getElementById('new-event-input') as HTMLInputElement;
        const category = (document.getElementById('new-event-category') as HTMLSelectElement).value as SpaceEvent['category'];
        const recurring = (document.getElementById('new-event-recurring') as HTMLInputElement).checked;
        const title = input.value.trim();
        if (!title) return;

        const badges = { date: '💑', birthday: '🎂', holiday: '🎉', anniversary: '❤️' };
        await onAddEvent({
            event_date: selectedDateStr,
            title: `${badges[category]} ${title}`,
            category,
            recurring,
        });

        input.value = '';
        (document.getElementById('new-event-recurring') as HTMLInputElement).checked = false;
        confetti({ particleCount: 40, spread: 50 });
        drawCalendar();
    });

    drawCalendar();
}

function renderCoupons(
    container: HTMLElement,
    space: SpaceConfig,
    redeemedIds: string[],
    onRedeem: (id: string) => Promise<void>
) {
    const coupons = space.coupons || [];
    container.innerHTML = `
        <h3 style="margin-bottom:6px; color:#ff4d6d;">Your VIP Love Coupons 🎟️</h3>
        <p style="margin-bottom:14px; font-size:0.9em;">Tap a coupon to redeem it!</p>
        <div class="card-grid">
            ${coupons
                .map((c) => {
                    const isUsed = redeemedIds.includes(c.id);
                    return `
                    <div class="interactive-item ${isUsed ? 'redeemed' : ''}" data-coupon-id="${c.id}">
                        <strong>${c.title}</strong>
                        <p style="font-size:0.85em; margin-top:6px;">${c.desc}</p>
                        <small style="display:block; margin-top:8px; color:#ff4d6d;">
                            ${isUsed ? '✓ Redeemed' : 'Tap to Redeem'}
                        </small>
                    </div>
                `;
                })
                .join('')}
        </div>
    `;

    container.querySelectorAll<HTMLElement>('[data-coupon-id]').forEach((card) => {
        card.addEventListener('click', async () => {
            const id = card.dataset.couponId!;
            if (redeemedIds.includes(id)) return;
            await onRedeem(id);
            confetti({ particleCount: 80, spread: 70 });
            renderCoupons(container, space, redeemedIds, onRedeem);
        });
    });
}