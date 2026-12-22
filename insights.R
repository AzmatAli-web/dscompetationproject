# Group duplicate listings by title, but intersect terms on individual records
# so two different descriptions cannot supply opposite halves of a match.
record_tokens <- lapply(split(project_text, passages$id), function(texts) {
  unique(unlist(strsplit(texts, " ", fixed = TRUE), use.names = FALSE))
})
catalog <- past[match(names(record_tokens), past$id), c("title", "key", "session", "faculty")]
rownames(catalog) <- NULL

term_evidence <- function(idea) {
  words <- setdiff(strsplit(canonical(idea), " ", fixed = TRUE)[[1]],
                   c(stop_words, "that", "from", "which", "this", "can", "will", "it", "as",
                     "by", "be", "or", "want", "is", "are", "our", "we", "into", "how"))
  words <- words[nchar(words) > 1]
  lapply(words, function(term) {
    ids <- which(vapply(record_tokens, function(x) term %in% x, logical(1)))
    list(term = term, count = length(unique(catalog$key[ids])), records = as.list(unname(ids - 1L)))
  })
}

# Rank the same passages for each method, before the display score thresholds.
method_comparison <- function(parts) {
  methods <- list(Keyword = lexical_score(parts), MiniLM = parts$cosine, Hybrid = parts$score)
  lapply(methods, function(values) {
    ids <- best(values, passages$key, limit = 3L, cutoff = .Machine$double.eps)
    lapply(ids, function(i) {
      list(title = past$title[match(passages$id[i], past$id)], score = round(values[i], 3))
    })
  })
}

# Make one point per distinct interest string, retaining every faculty name.
# The displayed projection is approximate. Neighbors use the full unit vectors.
interest_map <- function() {
  rows <- which(!nzchar(research$url))
  texts <- unique(research$text[rows])
  if (length(texts) < 3) return(list(points = list(), variance = 0))
  vectors <- Y[rows[match(texts, research$text[rows])], , drop = FALSE]
  fit <- prcomp(vectors, center = TRUE, rank. = 2)
  xy <- fit$x[, 1:2, drop = FALSE]
  variance <- sum(fit$sdev[1:2]^2) / sum(fit$sdev^2)
  cosines <- tcrossprod(vectors)
  diag(cosines) <- -Inf
  points <- lapply(seq_along(texts), function(i) {
    related <- head(order(cosines[i, ], decreasing = TRUE), 4L)
    members <- research$name[rows[research$text[rows] == texts[i]]]
    list(id = i, label = texts[i], x = unname(xy[i, 1]), y = unname(xy[i, 2]),
         names = as.list(members), near = lapply(related, function(j) {
           list(id = j, cosine = round(cosines[i, j], 3))
         }))
  })
  list(points = points, variance = round(variance, 4))
}
