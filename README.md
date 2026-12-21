# FYP Supervisor Finder

Explore past final year projects and faculty research at COMSATS University Islamabad, Abbottabad Campus. Enter an idea in English to see matching projects, supervisors, research interests and publication titles. Each result shows the evidence behind its score.

Original project by **Ikram Ullah**. This version adds data validation, a reproducible retrieval benchmark, two ranking modes and an updated React interface.

## Run locally

Use Git and R 4.4 or newer. In PowerShell, Command Prompt or a Linux terminal, run these commands.

```sh
git clone https://github.com/AzmatAli-web/dscompetationproject.git
cd dscompetationproject
Rscript run.R
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). Use Ctrl+C to stop the server.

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

To rebuild the React bundle after editing the UI, run `npm ci --prefix web` followed by `npm run build --prefix web`. Restart the R server after changing the data or indexes.

### Third-party components

- [Xenova/all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) model and vocabulary · [Apache 2.0](web/Apache-2.0.txt)
- ONNX Runtime Web 1.17.3 · [MIT](web/ORT-LICENSE.txt)
- React and React DOM · [MIT](web/React-LICENSE.txt)
