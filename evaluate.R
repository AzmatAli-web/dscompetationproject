# Retrieval diagnostic. Rank unique titles using only the first description window.
source("search.R")
titles <- which(passages$kind == "title" & !duplicated(passages$key))
queries <- which(passages$kind == "description")
queries <- queries[!duplicated(passages$key[queries])]
target <- match(passages$key[queries], passages$key[titles])
documents <- project_text[titles]
# Exclude exact title echoes and identical prompts across different titles.
prompts <- project_text[queries]
echo <- mapply(function(t, q) grepl(paste0(" ", t, " "), paste0(" ", q, " "), fixed = TRUE),
               documents[target], prompts)
keep <- !echo & !duplicated(prompts) & !duplicated(prompts, fromLast = TRUE)
queries <- queries[keep]
target <- target[keep]
if (!length(queries)) stop("No eligible queries")
ranks <- t(vapply(seq_along(queries), function(i) {
  j <- queries[i]
  parts <- rank_text(documents, X[titles, , drop = FALSE], X[j, ], passages$text[j])
  # Midranks prevent input order from deciding tied lexical scores.
  position <- function(s) rank(-s, ties.method = "average")[target[i]]
  c(Keyword = position(0.25 * parts$coverage + 0.15 * parts$phrase),
    MiniLM = position(parts$cosine), Hybrid = position(parts$score))
}, numeric(3)))
metrics <- data.frame(method = colnames(ranks), queries = nrow(ranks), titles = length(titles),
                      hit_at_1 = colMeans(ranks <= 1), hit_at_5 = colMeans(ranks <= 5),
                      mrr = colMeans(1 / ranks), row.names = NULL)
dir.create("output", showWarnings = FALSE)
write.csv(metrics, "output/benchmark.csv", row.names = FALSE)
write.csv(data.frame(id = passages$id[queries], title = passages$text[titles[target]], ranks),
          "output/query_ranks.csv", row.names = FALSE)
print(metrics, digits = 4)
