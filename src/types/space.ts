export interface GatePrompt {
    badge: string;
    question: string;
    subtext: string;
    yesLabel: string;
    noLabel?: string;
    gifUrl: string;
}

export interface TimelineChapter {
    date: string;
    title: string;
    story: string;
    imageUrl: string;
    caption: string;
}

export interface OpenWhenLetter {
    id: string;
    label: string;
    title: string;
    body: string;
    imageUrl: string;
    caption: string;
}

export interface LoveCoupon {
    id: string;
    title: string;
    desc: string;
}

export interface SpaceEvent {
    id?: string;
    space_id?: string;
    event_date: string; // 'YYYY-MM-DD'
    title: string;
    category: 'date' | 'birthday' | 'holiday' | 'anniversary';
    recurring: boolean;
}

export interface SpaceConfig {
    id?: string;
    owner_id?: string;
    slug: string;
    pet_name: string;
    anniversary_date: string;
    accepted_names: string[];
    passcode_hash: string;
    passcode_hint: string;
    gate_prompts: GatePrompt[];
    reasons: string[];
    timeline: TimelineChapter[];
    letters: OpenWhenLetter[];
    date_ideas: string[];
    coupons: LoveCoupon[];
}