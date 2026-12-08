# DataForge

**Build a form, collect an answer, and find the record in the same browser.**

CSE326 final project · B.Tech Computer Science and Engineering · Lovely Professional University

[Open DataForge](https://dataforgex.vercel.app/) · [Try the Workshop Feedback demo](https://dataforgex.vercel.app/workshop-demo.html)

![The live DataForge builder showing the three Workshop Feedback questions](docs/media/workshop-feedback-builder.jpg)

## What DataForge does

DataForge gives workshop organisers, student groups, and small teams a complete form workflow on one device.

| Area | What you can do |
| --- | --- |
| **Builder** | Start from scratch or choose one of eight templates. Configure eight question types, drag to reorder questions, preview the form, and save the draft. |
| **Forms** | Browse, edit, fill, and duplicate saved forms. A duplicate carries over the questions and starts with zero responses. |
| **Responses** | Submit answers with required-field validation, search submissions, open individual records, and export filtered results as CSV. |
| **Dashboard and Insights** | Review response activity, recent submissions, and summaries by question. Eight protected examples include 320 clearly labelled fictional responses. |
| **Settings** | Export local forms, responses, and preferences as JSON. Review available recovery options when local data cannot be read. |

## Workshop Feedback walkthrough

The demo asks what would turn a four-star workshop into a five-star one.

1. Select **Prepare workshop demo** to create an editable form and six fictional responses in your browser.
2. Open **Builder** and preview the session dropdown, required 1–5 rating, and optional written feedback.
3. Choose **Fill locally**. Select **Prototyping**, enter **“More time for the hands-on demo.”**, and submit before choosing a rating. The form identifies the missing rating and keeps your comment.
4. Select **4** and submit again. In **Responses** for this form, search for **hands-on** and open the new record.
5. In **Forms**, choose **Actions → Duplicate form only** to see the copy start with zero responses. Open **Settings → Export JSON Backup** to download a workspace backup.

[Start the walkthrough](https://dataforgex.vercel.app/workshop-demo.html)

## Run locally

Clone the repository and serve the `main` directory with Python 3’s static-file server. No dependency installation or build step is required.

```sh
git clone https://github.com/hyperbeastdev/DataForge.git
cd DataForge
python3 -m http.server 8000 --bind 127.0.0.1 --directory main
```

Open [the local homepage](http://127.0.0.1:8000/) or go straight to [the local workspace](http://127.0.0.1:8000/app.html).

## Implementation and scope

The submitted application uses **HTML5, CSS3, and vanilla JavaScript**. Vercel serves the static site. Form definitions, responses, and preferences are stored in `localStorage` for the current browser profile and site address. Form links rely on that local data. Cross-device collection, accounts, and cloud synchronisation are outside the scope of this submission.

The respondent form validates answers before saving. Each submission stores the question labels and rules alongside the answers, so past records can still be read after a form is edited.

| Path | Purpose |
| --- | --- |
| `main/index.html` | Public landing page and product walkthrough |
| `main/app.html` | Workspace shell, Builder, form runner, Responses, Insights, and Settings |
| `main/workshop-demo.html` | Optional setup for the submission walkthrough |
| `main/js/` and `main/css/` | Application modules and styles |
| `tests/`, `scripts/`, and `.github/workflows/` | Application regressions and repository validation |

## Verification and project notes

GitHub Actions runs **Repository validation**, including JavaScript syntax and local asset checks and automated coverage for form editing, storage, responses, and analytics. Run the application and validator tests locally with Node.js 22.

```sh
node --experimental-default-type=module --test tests/*.test.mjs scripts/validate.test.mjs
```

- [Academic release and viva notes](docs/academic-release.md)
- [Product blueprint](docs/source/DataForge_Master_Product_Blueprint_v2.docx)
- [Design system](docs/design/system.md)
- [Repository workflow and recovery history](docs/git-workflow.md)

**Project team:** Saurabh and Sawan
