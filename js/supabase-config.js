
// ==========================================
// KONFIGURASI SUPABASE PORTOFOLIO
// ==========================================

import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";


// ALAMAT PROYEK SUPABASE

const SUPABASE_URL =
    "https://braqazzmhbotcopguwyl.supabase.co";


// PUBLISHABLE KEY

const SUPABASE_KEY =
    "sb_publishable_EgSpsq2KSsOGSZTZ0Cuavg_mcFvcDGm";


// NAMA PENYIMPANAN DOKUMENTASI

export const STORAGE_BUCKET =
    "portfolio-documentation";


// KONEKSI SUPABASE

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        }
    }
);


// KATEGORI PENGALAMAN

export const CATEGORIES = {

    leadership:
        "Kepemimpinan, Organisasi & Manajemen",

    design:
        "Riset UX, Produk & Desain Visual",

    technology:
        "Data, Teknologi & Pengembangan Perangkat Lunak",

    teaching:
        "Pengajaran & Pemberdayaan Masyarakat"

};


// KATEGORI DOKUMENTASI

export const DOCUMENTATION_CATEGORIES = {

    photo: "Foto Kegiatan",

    certificate: "Sertifikat",

    poster: "Poster",

    design: "Desain dan Ilustrasi",

    screenshot: "Tangkapan Layar",

    other: "Dokumentasi Lainnya"

};


// PENGUJIAN KONEKSI

export async function testConnection() {

    const { data, error } = await supabase
        .from("experiences")
        .select("id")
        .limit(1);

    if (error) {

        console.error(
            "Koneksi Supabase gagal:",
            error.message
        );

        return false;

    }

    console.log(
        "Supabase berhasil terhubung!"
    );

    return true;

}
