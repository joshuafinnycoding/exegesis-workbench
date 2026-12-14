# Exegesis Workbench — Local-First Hermeneutics Bible Study

A local-first hermeneutics and Bible study web application featuring Observation–Interpretation–Application (OIA) notebooks, discourse arcing, historical/literary context & genre rules, parallel translations, Greek/Hebrew interlinear + Strong's lexicon + biblical concordance, personal book & Bible library indexing, and a strictly grounded local LLM Research Assistant powered by **Ollama**.

> **Open-Source Data Only:** This repository includes and fetches **only open-source / public-domain Bibles and lexicons** (`KJV`, `WEB`, `ASV`, `BSB`, OpenScriptures Strong's dictionaries, and STEPBible TAGNT/TAHOT interlinear). Third-party copyrighted Bibles, commercial lexicons, and personal study books are **not** included in Git—you can upload your own files locally into `data/` through the app.

---

## Included Open-Source Bibles & Lexicons

On first run, the app seeds starter passages, all 66 book introductions/outlines, genre guides, and starter lexicon entries automatically. Running the full seed fetches the complete open-source datasets into your local SQLite database (`data/hermeneutics.db`):

- **Bible Translations**
  - **BSB** — Berean Standard Bible
  - **WEB** — World English Bible
  - **KJV** — King James Version (1769)
  - **ASV** — American Standard Version (1901)
- **Lexicons & Original-Language Interlinear**
  - **Strong's Greek & Hebrew Dictionaries** (`openscriptures/strongs`)
  - **STEPBible TAGNT & TAHOT** (word-by-word Greek NT and Hebrew OT interlinear with Strong's IDs, morphology, and glosses across all 66 books)

---

## Quick Start

### 1. Prerequisites
- **Node.js 22+** (uses Node's built-in `node:sqlite`)
- **Ollama** (optional, required only for the **AI** Research Assistant tab)

### 2. Install & Seed Open-Source Bibles and Lexicons
```bash
npm install
npm run seed -- --full
```
*(Alternatively, you can start the app right away with `npm run dev`, open **Settings**, and click **Import Full Open Bibles & Strong’s**—or run `npm run seed -- --interlinear` for just TAGNT/TAHOT.)*

### 3. Run the App
```bash
npm run dev
```
- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:3001`

For production builds:
```bash
npm run build
npm start
```

---

## Loading Your Own Books, Bibles & Lexicons

All uploaded files stay locally on your machine in `data/uploads/` and `data/hermeneutics.db` (ignored by Git via `.gitignore`).

1. Open the **Library** tab in the left sidebar and click **Upload Book or Bible (PDF / EPUB)**.
2. Supported formats: `.pdf`, `.epub`, `.docx`, `.txt`, `.md`.
3. **Personal Study Books** *(Commentaries, Hermeneutics Textbooks, Theology)*:
   - Leave **Index as Bible Translation** unchecked and choose a category (`Commentary`, `Hermeneutics Textbook`, `Theology / Background`, or `Other Study Book`).
   - All sections are FTS5-indexed for library search, AI citations, and direct reading in the built-in **Book Reader**.
4. **Custom Bible Translations** *(e.g. PDF or EPUB Bibles)*:
   - Check **Index as Bible Translation** (auto-checked if the filename looks like a Bible), set a short translation code, and submit.
   - Once parsed, the translation automatically appears in the Top Bar Bible selector, Parallel Reader, Bible Search, and Concordance.
   - You can also use **Re-index** on any imported Bible card in the Library tab at any time.
5. **Scholarly Greek/Hebrew Lexicon PDFs (Optional)**:
   - Upload your own scholarly Greek or Hebrew lexicon PDF under **Other Study Book** in the Library tab.
   - When you click any interlinear word or Strong's ID in the **Lexicon** tab, the app matches the corresponding headword entry and displays it alongside Strong's and Occurrences, with an **Open Page →** link into the Book Reader.
6. **External Bible APIs (Optional)**:
   - In **Settings**, you can optionally configure an external Bible API token/ID to fetch chapters on demand.

---

## Using a Local LLM (Ollama) for Research AI

The **AI** tab in the right-hand Workbench runs entirely locally against [Ollama](https://ollama.com/) so your study notes and uploaded books never leave your computer.

### Step 1: Install and Start Ollama
1. Install Ollama from [ollama.com](https://ollama.com/) (macOS, Linux, or Windows).
2. Pull a local chat/instruction model. Recommended models:
   ```bash
   ollama pull gemma3:4b       # Fast and accurate on 8–16 GB RAM
   # Other good choices:
   ollama pull llama3.2
   ollama pull qwen2.5:7b
   ```
3. Make sure the Ollama server is running (if not already running as a desktop app/service):
   ```bash
   ollama serve
   ```
   By default Ollama listens on `http://127.0.0.1:11434`.

### Step 2: Connect in the App
1. Open the **AI** tab in the right Workbench.
2. Check the status pill at the top:
   - **Ollama Connected** (green dot) means the backend reached `http://127.0.0.1:11434` and loaded your installed models.
   - If you run Ollama on another port or machine, click **Settings** in the top bar, update **Ollama Endpoint URL**, choose your **Default Ollama Model**, and save.
3. Use the model dropdown in the **AI** tab to switch between any locally installed Ollama models at any time.
4. *(Optional)* Toggle **Think** if you use a reasoning model (such as `qwen3` / `qwen3.5` or `deepseek-r1`) and want to stream its step-by-step reasoning before the final answer.

### Step 3: Choosing Research Mode & Grounding
The Research Assistant is strictly grounded—it is prompted to cite **only** the passages from your active Bibles and retrieved excerpts from your uploaded books, and runs a deterministic grounding audit (`verifyGrounding`) on every completed response.

- **Books Only** mode:
  - Queries your uploaded study books **independently** with no Bible verse association.
  - Ideal for summarizing chapters, comparing authors, or extracting hermeneutical rules from textbooks.
- **Passage + Books** mode:
  - Combines the currently selected passage range (`Click` a verse, or **`Shift + Click`** to select a range like `Romans 8:1–4`) across your available Bible translations with relevant excerpts from your uploaded books (plus matching uploaded lexicon entries when you ask about Greek/Hebrew terms or lexicons).
  - Ideal for applying book principles directly to the text or comparing translations.
- **Book Scope filter**:
  - Use the dropdown (`Book Scope: All Study Books` or `Only: <Book Title>`) to restrict retrieval to a single uploaded book.
- **Citations & Grounding Check**:
  - Clickable `[Source N]` chips below each answer open the exact cited section inside the Book Reader.
  - Use **Show Sent Texts** on a response to inspect the exact Bible verses and book excerpts passed to the model.
  - Watch the grounding audit badge (`Verified` vs flagged unverified quotes/references) to double-check every quotation and verse citation.
