# Compare the student's original input, even when retrieval expanded the query.
# Keep the wording check separate from the score on the best single passage.
idea_check <- function(original, scores, cutoff, terms = term_evidence(original)) {
  validate_idea(original)
  same <- which(past$active & past$key == title_key(original))
  exact <- if (length(same)) past$title[same[1]] else NULL
  # Intersect within each listing first. Two listings with the same title
  # cannot jointly supply the terms of one match.
  all_count <- NULL
  if (length(terms)) {
    ids <- Reduce(intersect, lapply(terms, function(t) unlist(t$records, use.names = FALSE)))
    all_count <- length(unique(catalog$key[ids + 1L]))
  }
  list(sameTitle = exact, allCount = all_count,
       aboveCutoff = length(unique(passages$key[scores >= cutoff])),
       cutoff = cutoff, terms = lapply(terms, function(t) list(term = t$term, count = t$count)))
}

# Check the entire available listing, including words outside the best window.
shared_terms <- function(id, terms) {
  words <- vapply(terms, function(t) t$term, character(1))
  as.list(intersect(words, record_tokens[[id]]))
}
