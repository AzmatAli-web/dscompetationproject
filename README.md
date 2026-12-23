# FYP Supervisor Finder

Explore past final year projects and faculty research at COMSATS University Islamabad, Abbottabad Campus. Enter an idea in English to see matching projects, supervisors, research interests and publication titles. Each result shows the evidence behind its score.

Original project by **Ikram Ullah**. This version adds data validation, a reproducible retrieval benchmark, two ranking modes and an updated React interface.

[Three-minute competition walkthrough and judge questions](DEMO.md)

## Explore the project

- **Find** ranks faculty research and earlier projects independently. Shortlist up to three candidates per search, compare the source papers and use **Print brief / PDF** to save a meeting brief. A new search or page reload clears the shortlist.
- **Idea check** compares your wording with the active archive and lets you add one project comparison and a question to the meeting brief.
- **Term overlap** intersects normalized words within each available record, then counts distinct titles. Choose or remove terms to inspect the source projects. This is a keyword check, not an originality test.
- **Rankings** compares up to three positive-scoring projects per method before display cutoffs. Keyword scores have a different scale. Compare rank positions.
- **Research map** uses PCA on 42 distinct listed-interest vectors from 55 profiles. Identical interests share a point. The two displayed components capture 23.7% of the variance. Related profiles use cosine similarity in the full 384 dimensions. The topic chart counts faculty with evidence in each of the 12 topics.
- **Trends** compares mentions of 12 research topics by year. Switch between counts and percentages, inspect the matching records and export the complete table as CSV.
- **Model lab** recalculates the benchmark at server startup. Switch metrics, inspect the eight MiniLM top-five misses and compare the most recent live query.

## Compare your idea with earlier work

Run a search and select **Idea check**, or choose **Compare with my idea** under a past project. The three checks have different meanings.

| Check | How R computes it |
| --- | --- |
| Same title | Compare the original input with each active title after trimming, collapsing whitespace and ignoring case. |
| All key terms together | Normalize the original input, remove common words, and intersect matching listing IDs before counting distinct titles. If no usable words remain, the app reports that separately. |
| Score threshold | Count distinct titles whose best passage meets the selected search cutoff. This includes qualifying titles beyond the five displayed results. |

Choose a project to see its closest passage and cosine similarity. The shared and missing terms use the full available record for the selected project ID. The excerpt highlights literal spellings only. Search expansion can add words to the ranking query, but the comparison checks the student's original input. A title-only record gives no evidence about its implementation.

Select an unmentioned term for a discussion prompt. The prompts are templates for designing a test. They cannot establish novelty or plagiarism. Verify the older project report and check external literature before claiming a contribution. **Add comparison to brief** includes the selected project, term evidence and question in **Print brief / PDF**. The comparison stays in memory until removed, replaced, a new search succeeds or the page is reset or reloaded.

## Explore project trends

**Trends** opens a heatmap of the local project archive. Select a cell with the mouse or arrow keys. On small screens the Earlier and Later buttons change the year. Filter the evidence list by project title, supervisor, semester or the displayed keyword. **Find matches for this title** sends the title through the current search method, which clears any previous shortlist. The original project may appear in its own search results.

R checks the title and available description separately using the same 12 topic patterns as the faculty heatmap. A match shows the first normalized term from the title, or from the description if the title had no match. These are keyword mentions. The method can miss synonyms or detect incidental mentions.

- **Count** is the number of distinct matching titles that year. Each topic counts a title once per year, even if the term occurs many times. Projects may match multiple topics.
- **Share** divides Count by all distinct active titles recorded in that year, including projects that only have titles. The grid rounds to whole percentages. The detail panel shows one decimal place when needed.
- **Export trends CSV** includes both measures for every topic and year, along with annual totals and counts of titles without descriptions. Filtering the evidence list only changes the visible records.

The sample contains 189 distinct titles across 2018–2026. Annual totals add up to 190 because one title appears in two years. Coverage varies, especially in the first and last years. The figures describe the records available in this export and cannot establish university-wide demand.

## Blind test for supervisor relevance

Open **Model lab → Supervisor feedback** or choose **Try a blind test** on Find. Enter an idea before looking at named results. R takes the top three distinct faculty profiles from both MiniLM and Hybrid, before the usual display thresholds. It shuffles their union, so the same profile is rated once per round. The cards show stated interests and up to two paper titles that pass at least one search threshold. The cards omit names and hide ranks and methods until the reveal. Public research titles may still make someone recognizable.

Rate each profile on its fit to the idea. **Reveal rankings** compares the top three under each method. Select **Discard practice round** during rehearsals. Select **Save round locally** only for rounds intended for analysis.

| Measure | Calculation |
| --- | --- |
| Strong matches | Number of “Strong fit” grades among each method’s three positions. All saved rounds count. |
| nDCG@3 | No fit, Partial fit and Strong fit receive gains of 0, 1 and 3. Divide each gain by log2(rank + 1), sum the top three and divide by the best possible sum in the shared pool. |
| Mean nDCG@3 | Arithmetic mean across rounds with at least one positive rating. An all-zero round has no defined normalized score. |

**Export CSV** generates two rows per saved round. Profile numbers are local to that shuffled round. Grades in rank order use 0, 1 and 2. Blank nDCG means undefined. The browser stores only the grades and shuffled positions for both methods under the current local address and port. It saves no idea text, faculty names or participant identifiers. Anyone sharing that browser profile can access the saved results. **Clear saved rounds** requires confirmation.

These judgments cover topical relevance within the pooled candidates. They do not establish supervision quality or availability. Different rounds can come from the same person. Disclose the number of rounds and avoid interpreting the count as unique students. The public project contains no sample votes. The interface hides ranking details during rating, but the local browser receives them to compute results. This is a classroom demonstration, not a tamper-resistant study.

## Run locally

Use Git and R 4.4 or newer. In PowerShell, Command Prompt or a Linux terminal, run these commands.

```sh
git clone https://github.com/AzmatAli-web/dscompetationproject.git
cd dscompetationproject
Rscript run.R
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). Use Ctrl+C to stop the server.

If you already cloned this repository, stop the running server and run `git pull --ff-only origin main` in the project folder. Restart the server and refresh the browser.

**RStudio on Windows** — If PowerShell cannot find Rscript, open `dscompetationproject.Rproj` in the cloned folder. Run `source("run.R")` in the R console. Stop the server with Esc.

On first launch, R installs any missing packages from CRAN. You may need internet access and a writable R library. If prompted, allow R to create a personal library. You can also install dependencies in R ahead of time.

```r
install.packages(c("Matrix", "jsonlite", "httpuv"), repos = "https://cloud.r-project.org")
```

On Ubuntu, the equivalent system packages are available via `sudo apt install r-base r-cran-matrix r-cran-jsonlite r-cran-httpuv`. If port 8080 is occupied, set `Sys.setenv(FYP_PORT = "8081")` before sourcing the script, then open the new port.

The React bundle, ONNX runtime, MiniLM weights and vector indexes are included. No API key or Node installation is needed to run the app. The model is stored in three parts which the server joins in memory. Queries stay on your computer. Following a publication link opens OpenAlex.

## Try it

- **Automated grading system using Flutter** in Hybrid mode retrieves a programming education project that mentions automated grading. Its result also points out that Flutter is absent from the project description.
- **UAV forest monitoring** in MiniLM mode retrieves a precision forestry project.
- **Parking management and ticketing** finds related transport projects.

The two result lists are independent. Past supervision is historical evidence. Research matches come from faculty interests and publication titles. Check authorship, project scope and current availability with the department.

## Data and analysis

| Input | Coverage | How it is used |
| --- | --- | --- |
| PastProjects.csv | 192 records, 189 distinct active titles | Exclude one test record, group repeated titles and retain the titles of 19 attachment-only entries. |
| Faculty55.csv | 55 profiles | Identify stated interests for the heatmap and search. |
| Publications.csv | 318 faculty–work pairs across 214 distinct works | Deduplicate within each faculty member. Keep coauthors. Use 208 distinct titled works for search. |

The source is the supplied historical export, with faculty information from the [CUI directory](https://www.cuiatd.edu.pk/computer-science/faculty-profiles-cs/) and research metadata from [OpenAlex](https://openalex.org/). One embedded email address was removed and an invalid text separator was corrected. Department matches are provisional. Twelve faculty–work pairs lack titles. Their abstracts can still contribute to the analysis.

Run these commands from the repository root to reproduce the outputs. Only R and Matrix are needed for these three commands.

```sh
Rscript analysis.R
Rscript evaluate.R
Rscript tests.R
```

The R code is split by purpose. [dataset.R](dataset.R) validates inputs, [analysis.R](analysis.R) builds topic matrices, [trends.R](trends.R) groups project evidence by year, [passages.R](passages.R) constructs evidence windows, [search.R](search.R) handles retrieval, [comparison.R](comparison.R) checks title and term overlap, [insights.R](insights.R) prepares the map, overlap and method comparisons, and [evaluate.R](evaluate.R) computes the benchmark. [run.R](run.R) serves the app locally.

The analysis reads CSV data, creates a faculty data frame, cleans text, filters department matches and counts keyword evidence for 12 topics. Each publication count is divided by that faculty member's matched paper count. Topics can overlap. The heatmap weights listed interests at 60% and publication proportions at 40%. For the 22 profiles without matched works it uses listed interests alone. A dark cell may therefore reflect stated interest alone. A zero indicates no detected evidence.

- [Data quality report](output/data_quality.csv) and [topic summary](output/topic_summary.csv)
- [Faculty profiles](output/profiles.csv), [counts](output/counts.csv), [normalized proportions](output/normalized.csv) and [weighted scores](output/scores.csv)
- [Heatmap](output/heatmap.png) and [binary matrix](output/binary.csv). Positive scores become 1. The [sparse Matrix Market file](output/topics.mtx) uses the same row and column order.

## Search and evaluation

The browser encodes an idea as a normalized 384-dimensional MiniLM vector. R compares it with 1,173 project passages and 361 faculty evidence rows. Description windows contain up to 68 words with a 16-word overlap. Each title and faculty member can appear once, based on their strongest passage. Up to five results are shown in each list.

| Mode | Ranking | Minimum score |
| --- | --- | --- |
| Hybrid (default) | 60% cosine similarity, 25% weighted keyword coverage, 15% shared adjacent phrase | 0.26 |
| MiniLM | Cosine similarity alone | 0.35 |

Hybrid search discounts platform terms such as Flutter. The interface normalizes a few grading-related expressions before embedding. Weights and thresholds are heuristics. The scores are not probabilities.

### Can a project description retrieve its own title?

The evaluation uses the first description window for each eligible title as a query. It searches **titles only**, excludes exact title echoes and shared duplicate prompts, and uses average ranks for ties. It ranks all 189 titles without the interface cutoffs. The keyword baseline uses only the lexical parts of the hybrid score.

| Method | Queries | Hit at 1 | Hit at 5 | Mean reciprocal rank |
| --- | ---: | ---: | ---: | ---: |
| Keywords | 144 | 59.0% | 75.7% | 0.685 |
| MiniLM | 144 | 83.3% | 94.4% | 0.884 |
| Hybrid | 144 | 81.9% | 91.7% | 0.866 |

MiniLM led on this description-to-title task. Hit at 5 counts how often the source title appears among the first five results. Mean reciprocal rank rewards placing it nearer the top. This diagnostic uses the supplied corpus and does not measure real student preferences or supervisor suitability. See [summary metrics](output/benchmark.csv) and [per-query ranks](output/query_ranks.csv).

## Development

The app checks the data, tokenizer, model and index against a checksum manifest. After editing a source CSV or changing the passage logic, stop the server and rebuild the indexes with R, jsonlite and Node.js 22 or later. Run from the project root.

```sh
Rscript passages.R
node index.cjs
Rscript analysis.R
Rscript evaluate.R
Rscript tests.R
```

Run `node --test web/study.test.mjs` to check feedback scoring, invalid rounds and the CSV schema.

To rebuild the React bundle after editing the UI, run `npm ci --prefix web` followed by `npm run build --prefix web`. Restart the R server after changing the data or indexes.

### Third-party components

- [Xenova/all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) model and vocabulary · [Apache 2.0](web/Apache-2.0.txt)
- ONNX Runtime Web 1.17.3 · [MIT](web/ORT-LICENSE.txt)
- React and React DOM · [MIT](web/React-LICENSE.txt)
- DM Sans regular and bold · [SIL Open Font License 1.1](web/DM-Sans-OFL.txt)
