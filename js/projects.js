
/* ==========================================
   PROYEK PILIHAN - SUPABASE CMS
========================================== */

(function () {

    "use strict";

    let loading = false;

    const configURL = new URL(
        "js/supabase-config.js",
        document.baseURI
    ).href;


    // ======================================
    // PEMBUAT ELEMEN
    // ======================================

    function element(tag, className, text) {

        const node = document.createElement(tag);

        if (className) {
            node.className = className;
        }

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;

    }


    // ======================================
    // MEMILIH FOTO SAMPUL
    // ======================================

    function getCover(item) {

        return [
            ...(item.experience_documentation || [])
        ]

        .filter(doc =>

            /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(
                doc.storage_path || ""
            )

        )

        .sort((a, b) =>

            Number(b.is_cover) -
            Number(a.is_cover) ||

            a.sort_order - b.sort_order

        )[0] || null;

    }


    // ======================================
    // SAMPUL ALTERNATIF
    // ======================================

    function createPlaceholder(item) {

        const wrapper = element(

            "div",

            "w-full h-full flex flex-col " +
            "items-center justify-center " +
            "bg-gradient-to-br from-pink-50 " +
            "via-rose-100 to-white p-6 text-center"

        );


        wrapper.append(

            element(
                "span",
                "text-pink-300 text-4xl mb-4",
                "✦"
            ),

            element(
                "h3",
                "font-aesthetic italic text-3xl text-rose-500",
                item.title
            ),

            element(
                "p",
                "text-[10px] font-bold tracking-widest text-pink-400 mt-4",
                "PROYEK PILIHAN"
            )

        );

        return wrapper;

    }


    // ======================================
    // MEMUAT FOTO PROYEK
    // ======================================

    async function loadCover(

    wrapper,
    item,
    supabase,
    bucket
) {

    const cover = getCover(item);

    if (!cover) {

        wrapper.replaceChildren(
            createPlaceholder(item)
        );

        return;

    }

    try {

        const { data, error } = await supabase

            .storage
            .from(bucket)
            .createSignedUrl(
                cover.storage_path,
                600
            );

        if (error) throw error;

        if (!data?.signedUrl) {

            throw new Error(
                "Foto sampul tidak tersedia."
            );

        }

        const img = element(

            "img",

            "w-full h-full object-contain " +
            "group-hover:scale-105 transition duration-700"

        );

        img.alt =
            cover.alt_text ||
            cover.title ||
            item.title;

        img.loading = "lazy";

        img.decoding = "async";

        img.addEventListener("error", () => {

            wrapper.replaceChildren(
                createPlaceholder(item)
            );

        }, { once: true });

        img.src = data.signedUrl;

        wrapper.replaceChildren(img);

    } catch (error) {

        console.warn(
            "Gagal memuat foto proyek:",
            item.title,
            error
        );

        wrapper.replaceChildren(
            createPlaceholder(item)
        );

    }

}


    // ======================================
    // MEMBUAT KARTU PROYEK
    // ======================================

    function createProjectCard(
        item,
        index,
        supabase,
        bucket
    ) {

        const card = element(

            "article",

            "project-card group min-w-0"

        );


        // FOTO SAMPUL

        const imageWrapper = element(

            "div",

            "overflow-hidden rounded-[28px] " +
            "aspect-video bg-pink-50 relative"

        );


        imageWrapper.appendChild(
            createPlaceholder(item)
        );


        card.appendChild(imageWrapper);


        // JUDUL DAN NOMOR

        const header = element(

            "div",

            "mt-5 flex items-start " +
            "justify-between gap-4"

        );


        const information = element(
            "div",
            "min-w-0"
        );


        information.appendChild(

            element(

                "h3",

                "font-aesthetic text-2xl " +
                "font-bold text-gray-900 break-words",

                item.title

            )

        );


        if (item.role) {

            information.appendChild(

                element(

                    "p",

                    "text-pink-500 text-xs " +
                    "font-bold mt-2",

                    item.role

                )

            );

        }


        if (item.description) {

            information.appendChild(

                element(

                    "p",

                    "text-gray-500 text-sm " +
                    "leading-relaxed mt-3 break-words",

                    item.description

                )

            );

        }


        const number = element(

            "span",

            "text-gray-300 text-3xl font-black " +
            "font-aesthetic mt-1 flex-shrink-0",

            String(index + 1).padStart(2, "0")

        );


        header.append(information, number);

        card.appendChild(header);


        // KEAHLIAN DAN TEKNOLOGI

        const skills = element(
            "div",
            "mt-3 flex flex-wrap"
        );


        (item.skills || [])

            .slice(0, 5)

            .forEach(skill => {

                skills.appendChild(

                    element(
                        "span",
                        "project-tag",
                        skill
                    )

                );

            });


        if (skills.childElementCount) {

            card.appendChild(skills);

        }


        // TAUTAN PROYEK

        const links = element(
            "div",
            "flex flex-wrap gap-3 mt-5"
        );


        (item.links || []).forEach(itemLink => {

            try {

                const url = new URL(itemLink.url);

                if (!["http:", "https:"].includes(
                    url.protocol
                )) return;


                const link = element(

                    "a",

                    "text-xs font-bold text-pink-500 " +
                    "hover:underline",

                    (itemLink.label || "Lihat Proyek") +
                    " ↗"

                );


                link.href = url.href;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                links.appendChild(link);

            } catch {

                // Abaikan tautan tidak valid.

            }

        });


        if (links.childElementCount) {

            card.appendChild(links);

        }


        // MUAT FOTO TANPA MENGHAMBAT INFORMASI

        loadCover(
            imageWrapper,
            item,
            supabase,
            bucket
        );


        return card;

    }


    // ======================================
    // MEMUAT PROYEK PILIHAN
    // ======================================

    async function initializeProjects() {

        if (loading) return;


        const section =
            document.getElementById("projects");

        if (!section) return;


        const container =
            section.querySelector(".grid");

        if (!container) return;


        loading = true;


        // LABEL BAHASA INDONESIA

        const label =
            section.querySelector(".section-label");

        if (label) {

            label.textContent =
                "Karya & Pengembangan";

        }


        container.replaceChildren(

            element(

                "p",

                "col-span-full text-center " +
                "text-gray-500 py-10 text-sm",

                "Memuat proyek pilihan..."

            )

        );


        try {

            const config = await import(configURL);

            const supabase = config.supabase;

            const bucket = config.STORAGE_BUCKET;


            // AMBIL PROYEK DARI SUPABASE

            const { data, error } = await supabase

                .from("experiences")

                .select("*, experience_documentation(*)")

                .eq("is_published", true)

                .eq("is_selected_work", true)

                .order("sort_order", {
                    ascending: true
                })

                .order("created_at", {
                    ascending: false
                });


            if (error) {
                throw error;
            }


            const projects = data || [];


            if (!projects.length) {

                container.replaceChildren(

                    element(

                        "p",

                        "col-span-full text-gray-500 " +
                        "text-center py-10 text-sm",

                        "Belum ada proyek pilihan."

                    )

                );

                return;

            }


            const cards = projects.map(
                (item, index) =>

                    createProjectCard(
                        item,
                        index,
                        supabase,
                        bucket
                    )
            );


            container.replaceChildren(...cards);


            // ANIMASI GSAP

            if (

                window.gsap &&
                window.ScrollTrigger &&

                !window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches

            ) {

                try {

                    cards.forEach(card => {

                        window.gsap.from(card, {

                            opacity: 0,

                            y: 25,

                            duration: 0.7,

                            ease: "power3.out",

                            scrollTrigger: {

                                trigger: card,

                                start: "top 95%",

                                once: true

                            }

                        });

                    });

                    window.ScrollTrigger.refresh();

                } catch (error) {

                    console.warn(error);

                }

            }


            console.log(
                projects.length +
                " proyek pilihan berhasil dimuat."
            );


        } catch (error) {

            const errorBox = element(

                "div",

                "col-span-full text-center p-8 " +
                "rounded-2xl bg-pink-50"

            );


            errorBox.append(

                element(

                    "p",

                    "font-bold text-rose-600 mb-3",

                    "Proyek pilihan gagal dimuat."

                ),

                element(

                    "p",

                    "text-xs text-gray-500 mb-5 break-all",

                    error.message || String(error)

                )

            );


            const retry = element(

                "button",

                "px-6 py-3 rounded-full " +
                "bg-pink-500 text-white text-xs font-bold",

                "Coba Lagi"

            );


            retry.type = "button";

            retry.addEventListener(
                "click",
                initializeProjects
            );


            errorBox.appendChild(retry);

            container.replaceChildren(errorBox);


        } finally {

            loading = false;

        }

    }


    // ======================================
    // JALANKAN SISTEM
    // ======================================

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initializeProjects,

            { once: true }

        );

    } else {

        initializeProjects();

    }

})();
