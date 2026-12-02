import fs from 'node:fs/promises';
import path from 'node:path';
import { supabase } from '../supabase/client.js';
import { json } from 'node:stream/consumers';

// cwd = current working directoy
const BASE_JSON_PATH = path.join(process.cwd(), 'config', 'chamelia-base.json');

// set default base if no value is passed
export async function getConfigByMode({ mode = 'base', brandId = null}){
    "use cache";
    // base mode
    if ( mode === 'base' || !brandId || brandId === 'chamelia-base' ) {
        const jsonRaw = await fs.readFile(BASE_JSON_PATH, 'utf-8');
        return JSON.parse(jsonRaw);
    }

    // brand mode
    const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('brand_id', brandId)
        .single();

    if (error) {
        throw new Error(`error in Supabase when fetching brand_id ${brandId}: ${error.message}`);
    }

    return data;
}