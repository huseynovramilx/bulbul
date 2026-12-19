# Bülbül — İngilis Dili (`az-Latn` -> `en`)

> *"İngiliscə bülbül kimi danış! Öz ana dilində, gündə cəmi 5 dəqiqəyə öyrən."*

**Bülbül** ana dili Azərbaycan dili (`az-Latn`) olan öyrəncilər üçün sıfırdan hazırlanmış pulsuz, interaktiv Proqressiv Veb Tətbiqdir (PWA).

## Əsas Xüsusiyyətlər

- **100% Təbii Azərbaycan Dili (`az-Latn`):** Bütün interfeys, yoxlama ekranı, mikro-izahlar və *Qrammatika İpucu* vərəqləri Azərbaycan dilinin məntiqinə uyğun yazılıb.
- **Azərbaycanca -> İngiliscə Dil Körpüləri:**
  1. **SOV -> SVO Söz Sırası:** *Mən alma yeyirəm* -> *I eat an apple*.
  2. **Mütləq Xəbər Bağlayıcısı (`am / is / are`):** *O həkim(dir)* -> *She is a doctor* (*She doctor* səhvinin qarşısını alır).
  3. **Cins Əvəzlikləri (`he / she / it` & `his / her` vs. `o` / `onun`):** Murad, Leyla, Kamran kontekst ipucları ilə tam dəqiq fərqləndirmə.
  4. **Artikllar (`a / an / the`):** Qeyri-müəyyən *alma* (*an apple*) ilə müəyyən təsirlik şəkilçili *almanı* (*the apple*) fərqi.
  5. **Fonetik Körpülər:** Azərbaycan `ə` (`/æ/`) səsinin *cat / man / happy* sözləri ilə uyğunluğu və `c`, `x`, `th`, `w/v` tələffüz qeydləri.
- **6 Tapşırıq Növü & 160 Dərs (32 Tam CEFR A1, A2, B1 & B2 Bölməsi, 961 söz, 1 873 tapşırıq, 32 suallıq səviyyə yoxlaması):** `multiple_choice_intro`, `word_bank`, `listen_and_build` (`1.0x` + `0.72x` tısbağa rejimi), `match_pairs`, `fill_blank`, `type_answer` (ekranüstü `[ə] [ı] [ö] [ü] [ğ] [ş] [ç]` düymələri ilə).
- **Ağıllı Cavab Yoxlayıcısı (`src/lib/grader.ts`):** İngiliscə qısaldılmış formaları (`she's <-> she is`, `don't <-> do not`), Azərbaycanca ASCII klaviatura yazılışlarını (`e->ə`, `sh->ş`, `ch->ç`, `gh/g->ğ`, `i->ı`, `o->ö`, `u->ü` + xatırlatma bildirişi) və >4 hərfli qeyri-qrammatik sözlərdə Levenshtein `<= 1` hərf xətasını dəstəkləyir.
- **Ürəksiz Motivasiya + SM-2 Təkrar Sistemi (`src/lib/srs.ts`):** Səhv cavablar cəzalandırılmır, dərsin sonuna yenidən əlavə edilir. Zəif sözlər SM-2 alqoritmi ilə seçilir.
- **100% Statik Eksport & GitHub Pages:** Heç bir server asılılığı olmadan `next build` vasitəsilə `./out` qovluğuna eksport edilir.

## Quraşdırma və Yoxlama

```bash
npm install
npm test                    # Grader və SM-2 vahid testləri (Vitest)
npm run validate:curriculum # Zod sxemi və pedaqoji qayda yoxlaması
npm run dev                 # Lokal inkişaf serveri
npm run build               # Statik eksport (./out)
```

## Könüllü Mühit Dəyişənləri (`.env.local`)

 `.env.example` faylına baxın:
- `NEXT_PUBLIC_BASE_PATH` — GitHub Pages alt yolu (məsələn `/bulbul`).
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Google OAuth / Email OTP və Qonaq-Hesab bulud sinxronizasiyası (`supabase/migrations/001_initial_schema.sql`).
- `OPENAI_API_KEY` — `npm run generate:tts` ilə `/public/audio/<sha256>.mp3` fayllarını yaratmaq üçün (olmadıqda brauzerin `speechSynthesis` mühərriki avtomatik işləyir).
