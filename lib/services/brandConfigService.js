import fs from 'node:fs/promises';
import path from 'node:path';
import { supabase } from '../supabase/client.js';
import { transformForFrontend } from '@/utils/functions.js';
import { BRAND_LIST } from '@/utils/config.js';
import { cacheLife, cacheTag } from 'next/cache.js';

// cwd = current working directoy
const BASE_JSON_PATH = path.join(process.cwd(), 'config', 'chamelia-base.json');


// IF WE NEED BASE CONFIG
async function getBaseConfig() {
    'use cache';
    cacheLife('days');
    cacheTag('baseConfig');

    const jsonRaw = await fs.readFile(BASE_JSON_PATH, 'utf-8');
    const frontendJSONData = transformForFrontend(JSON.parse(jsonRaw));

    return frontendJSONData;

}

// IF WE NEED BRAND CONFIG
async function getBrandFromDB(brandId) {

        const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('brand_id', brandId)
        .single();

    if (error) {
        throw new Error(`error in Supabase when fetching brand_id ${brandId}: ${error.message}`);
    }
    
    const frontendReadyData = transformForFrontend(data);

    // return structured json
    return frontendReadyData;
}

// IF WE NEED INITIAL CONFIG

export async function getInitialConfigList() {
    'use cache';
    const baseConfig = await getBaseConfig();

    const brandsConfig = await Promise.all(
        BRAND_LIST.map((brandItem) => {
        const id = typeof brandItem === 'string' ? brandItem : brandItem.brand_id;
        return getBrandFromDB(id);
        })
    );

    return {
        base: baseConfig,
        brands: brandsConfig,
    };
}

// IF WE NEED CONFIG BASED ON MODE SWITCH
// set default base if no value is passed
export async function getConfigByMode({ mode = 'base', brandId = null } = {}) {
    if (mode === 'base' || !brandId || brandId === 'chamelia-base') {
        return getBaseConfig();
    }

    return getBrandFromDB(brandId);
}

