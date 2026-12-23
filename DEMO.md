# Competition demo · FYP Supervisor Finder

## Before presenting

Open the RStudio project and run `source("run.R")`. Visit [the local app](http://127.0.0.1:8080). Run the first example once to load the model, then select **Start over**. Keep R running. The installed app works offline, including its model, research map and benchmark. Opening an external paper requires internet access.

## Three-minute walkthrough

| Time | Show | What to say |
| --- | --- | --- |
| 0:00–0:20 | Find | “A student has an idea but needs to know who works on it and what earlier students tried. We bring both kinds of evidence into one local search.” |
| 0:20–0:55 | Choose **Wireless sensor networks for smart farming**. Open **Why this match?** | “The browser converts my idea into 384 numbers with MiniLM. R checks research interests and publication titles. For this result I can show the paper, keyword coverage and similarity score.” |
| 0:55–1:20 | Shortlist two candidates, open **Shortlist** and choose **Print brief / PDF**. Close the print dialog. | “I can compare interests and papers and bring the evidence to a meeting. The department still needs to confirm availability.” |
| 1:20–1:50 | Select **Start over**, run **Automated grading system using Flutter** in Hybrid mode, then choose **Term overlap**. Deselect Flutter. | “One project mentions grading and five mention Flutter. None of the available records mentions both. Removing Flutter shows a relevant grading project. Different wording and missing descriptions can hide earlier work.” |
| 1:50–2:20 | Open **Research map**, choose **networking** and click a related profile. | “We used principal component analysis to place the interest vectors on a screen. The plot keeps about 24% of their variance, so we calculate neighbors using the full vectors.” |
| 2:20–3:00 | Open **Model lab**, show Hit at 5 and the first missed example. | “Given a description, MiniLM retrieved the original title in the top five in 136 of 144 cases. The title Envision came 92nd. It gives the model little information about the project. The next study should ask students and faculty to judge recommendation quality directly.” |

## Optional 30-second demo of Idea check

1. Run **Automated grading system using Flutter** in Hybrid mode. Open **Idea check**. In this archive, five titles reach the Hybrid cutoff. No single listing contains both normalized terms, grading and Flutter.
2. Select **AI Programming Learning Application (WEB)**. Point out “automated grading” in the passage. Its available text does not mention Flutter. Five other distinct titles mention Flutter.
3. Choose **Add comparison to brief** and open **Print brief / PDF**. Explain how you would test the proposed difference. For example, give students the same grading task on two interfaces and compare time and errors.

**What can we conclude?** “We found a related project and a difference in the recorded text. We still need to check the earlier implementation and test whether the change helps users.”

**Why are the counts different?** Hybrid combines meaning, keyword coverage and phrases. It can retrieve related work even if a word is missing. The all-terms count requires every retained term in the same record.

**Where is the code?** Open `comparison.R` for archive counts and shared terms, `search.R` for ranking and cutoffs, and `web/IdeaCheck.jsx` for the comparison and question templates. To demonstrate the wording check in RStudio, run the following in a separate session from the project root.

```r
source("search.R")
terms <- term_evidence("Automated grading system using Flutter")
sapply(terms, function(t) c(term = t$term, titles = t$count))
shared_terms("160", terms)
```

Replace `"160"` with `"55"` to switch from the project mentioning grading to one mentioning Flutter.

## Optional 30-second demo of Trends

1. Open **Trends**. Choose **AI & ML** for 2024 and 2025 in **Count** mode. The count rises from 24 to 25.
2. Switch to **Share**. Read the exact figures from the side panel. “In 2024 we found AI or ML terms in 24 of 48 titles or descriptions. In 2025 we found them in 25 of 31. The share rose from 50% to 80.6% because the archive contains fewer projects for 2025.”
3. Pick a project, point out the matched term and its source, and select **Find matches for this title** to connect it to faculty research. Use **Export trends CSV** to take the figures into a spreadsheet.

**How did you calculate that?** We cleaned the project text, applied 12 keyword patterns in R, grouped records by year and removed repeated titles within each topic and year. We divided each topic count by that year's distinct title count. A single project can mention several topics.

**Does that prove AI projects became more popular?** The comparison describes mentions in the available records. We have no guarantee the archive is complete or that every mention identifies the main topic of a project.

**Live R check** · Run these commands in a second session from the project root, or stop the web server first.

```r
source("analysis.R")
source("trends.R")
archive <- project_trends(past)
topic <- match("AI & ML", archive$topics)
do.call(rbind, lapply(archive$years, function(y) {
  n <- y$cells[[topic]]$count
  data.frame(year = y$year, matched = n, total = y$total,
             percent = round(100 * n / y$total, 1))
}))
```

To demonstrate a code change, replace `"AI & ML"` with `"Security"` and rerun the last two expressions.

## Questions judges may ask

**Did you train this language model?** We use a pretrained MiniLM encoder locally. Our work covers cleaning, indexing, ranking, visualization and evaluation. We did not fine-tune MiniLM.

**Why keep Hybrid?** MiniLM was strongest on the title benchmark. Hybrid lets us show how explicit terms and shared phrases change rankings for short ideas. Open **Rankings** to compare the same query. Compare positions because the score scales differ.

**What does the reported percentage measure?** Each eligible description was searched against 189 unique titles. Exact title echoes and repeated prompts were removed. A hit means its own title ranked in the top five. The benchmark does not estimate supervisor suitability, novelty or acceptance rates.

**What could go wrong?** Publication attribution is provisional. Twenty-two faculty profiles have no matched works, and 19 project descriptions refer only to missing attachments. English word matching can miss synonyms. No availability data is included.

**How do you reproduce the results?** Run `Rscript tests.R` and `Rscript evaluate.R` from the repository root. See [per-query ranks](output/query_ranks.csv) and the [data quality report](output/data_quality.csv).

## Optional audience test · One minute

1. Open **Model lab → Supervisor feedback**. Invite a judge to enter an idea before viewing any named search results.
2. Have the judge rate each profile by how closely its evidence fits the idea. A profile selected by both models appears once.
3. Choose **Reveal rankings**. Compare the number of strong matches and whether each method put the highest-rated evidence first. If both methods agree, report the tie.
4. Choose **Discard practice round** during the demo. For real evaluation, agree in advance which rounds will count and save all such rounds consistently, including unfavorable ones. Export the paired results from **Saved feedback**.

The 94.4% result belongs to the historical title retrieval benchmark. The new test measures a person's assessment of topic fit and begins with zero saved rounds.
