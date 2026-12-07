import { createClient } from '@supabase/supabase-js';
import type { SpaceConfig, SpaceEvent } from '../types/space';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function getSpaceBySlug(slug: string): Promise<SpaceConfig | null> {
    const { data, error } = await supabase
        .from('spaces')
        .select('*')
        .eq('slug', slug.toLowerCase().trim())
        .single();

    if (error || !data) return null;
    return data as SpaceConfig;
}

export async function getMySpace(userId: string): Promise<SpaceConfig | null> {
    const { data, error } = await supabase
        .from('spaces')
        .select('*')
        .eq('owner_id', userId)
        .single();

    if (error || !data) return null;
    return data as SpaceConfig;
}

export async function upsertSpace(space: SpaceConfig): Promise<SpaceConfig> {
    const { data, error } = await supabase
        .from('spaces')
        .upsert(space, { onConflict: 'owner_id' })
        .select()
        .single();

    if (error) throw error;
    return data as SpaceConfig;
}

export async function uploadMemoryPhoto(userId: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop() || 'jpg';
    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabase.storage
        .from('couple-memories')
        .upload(filePath, file, { upsert: true });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('couple-memories').getPublicUrl(filePath);
    return data.publicUrl;
}

export async function getSpaceEvents(spaceId: string): Promise<SpaceEvent[]> {
    const { data } = await supabase
        .from('space_events')
        .select('*')
        .eq('space_id', spaceId)
        .order('event_date', { ascending: true });

    return (data as SpaceEvent[]) || [];
}

export async function addSpaceEvent(event: SpaceEvent): Promise<SpaceEvent | null> {
    const { data, error } = await supabase
        .from('space_events')
        .insert(event)
        .select()
        .single();

    if (error) return null;
    return data as SpaceEvent;
}

export async function deleteSpaceEvent(eventId: string): Promise<void> {
    await supabase.from('space_events').delete().eq('id', eventId);
}

export async function getRedeemedCoupons(spaceId: string): Promise<string[]> {
    const { data } = await supabase
        .from('coupon_redemptions')
        .select('coupon_id')
        .eq('space_id', spaceId);

    return (data || []).map((row) => row.coupon_id);
}

export async function redeemCoupon(spaceId: string, couponId: string): Promise<void> {
    await supabase
        .from('coupon_redemptions')
        .insert({ space_id: spaceId, coupon_id: couponId });
}