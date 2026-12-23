source("passages.R")

check_index <- function() {
  manifest <- read.table("data/index.md5", col.names = c("hash", "path"), colClasses = "character")
  actual <- unname(tools::md5sum(manifest$path))
  if (anyNA(actual) || !identical(actual, manifest$hash))
    stop("Search data or model changed. Restore files or run Rscript passages.R and node index.cjs.")
}

load_vectors <- function(file, rows) {
  if (!file.exists(file) || file.size(file) != rows * 384 * 4)
    stop("Wrong vector file size: ", file)
  values <- readBin(file, "numeric", rows * 384, size = 4, endian = "little")
  vectors <- matrix(values, ncol = 384, byrow = TRUE)
  if (any(!is.finite(vectors)) || any(abs(rowSums(vectors^2) - 1) > 0.01))
    stop("Invalid embeddings: ", file)
  vectors
}

check_index()
X <- load_vectors("data/vectors.bin", nrow(passages))
Y <- load_vectors("data/research.bin", nrow(research))

unit_vector <- function(v) {
  if (!is.numeric(v) || !is.null(dim(v)) || length(v) != 384L || any(!is.finite(v)))
    stop("Expected a finite 384-element vector")
  norm <- sqrt(sum(v^2))
  if (!is.finite(norm) || norm <= 1e-12) stop("Invalid vector norm")
  v / norm
}

# Canonical forms make phrase matching case- and punctuation-insensitive.
canonical <- function(text) {
  s <- trimws(gsub("[^a-z0-9]+", " ", tolower(text)))
  gsub("\\b(graded|grader|grading|grades?|auto marking)\\b(?! point)", "grading", s, perl = TRUE)
}
project_text <- canonical(passages$text)
faculty_text <- canonical(research$text)

stop_words <- c("", "a", "an", "the", "using", "with", "based", "for", "in", "of",
                "and", "on", "to", "my", "i", "build", "project", "system", "automated",
                "automatic", "application", "app")
lexical_score <- function(parts) 0.25 * parts$coverage + 0.15 * parts$phrase

rank_text <- function(documents, vectors, v, idea) {
  similarity <- as.numeric(vectors %*% unit_vector(v))
  tokens <- strsplit(canonical(idea), " ", fixed = TRUE)[[1]]
  skip <- c("", "a", "an", "the", "using", "with", "based", "for", "in", "of",
            "and", "on", "to", "my", "i", "build", "project")
  words <- setdiff(tokens, stop_words)
  weights <- ifelse(words %in% c("flutter", "react", "android", "web", "python"), 0.35, 1)
  padded <- paste0(" ", documents, " ")
  coverage <- numeric(length(documents))
  for (i in seq_along(words)) {
    coverage <- coverage + weights[i] * grepl(paste0(" ", words[i], " "), padded, fixed = TRUE)
  }
  coverage <- coverage / max(1, sum(weights))

  adjacent <- rep(FALSE, length(documents))
  if (length(tokens) > 1) {
    for (i in 2:length(tokens)) {
      pair <- tokens[(i - 1):i]
      if (any(pair %in% skip)) next
      phrase <- paste0(" ", paste(pair, collapse = " "), " ")
      adjacent <- adjacent | grepl(phrase, padded, fixed = TRUE)
    }
  }
  data.frame(cosine = similarity, coverage = coverage, phrase = adjacent,
             score = 0.60 * similarity + 0.25 * coverage + 0.15 * adjacent)
}

best <- function(scores, groups, limit = 5L, cutoff = 0.26) {
  order_id <- order(scores, decreasing = TRUE)
  eligible <- order_id[is.finite(scores[order_id]) & scores[order_id] >= cutoff]
  head(eligible[!duplicated(groups[eligible])], limit)
}

evidence <- function(ranks, i) {
  list(score = round(ranks$score[i], 3), cosine = round(ranks$cosine[i], 3),
       coverage = round(ranks$coverage[i], 3), phrase = ranks$phrase[i])
}

validate_idea <- function(idea) {
  if (!is.character(idea) || length(idea) != 1 || is.na(idea) ||
      nchar(idea) > 500 || !nzchar(canonical(idea))) stop("Enter an idea in English, up to 500 characters.")
}

cutoffs <- c(hybrid = 0.26, semantic = 0.35)
source("insights.R")
source("comparison.R")

semantic_search <- function(idea, v, mode = "hybrid", original = idea) {
  if (!identical(mode, "hybrid") && !identical(mode, "semantic")) stop("Unknown search mode")
  validate_idea(idea)
  pr <- rank_text(project_text, X, v, idea)
  fr <- rank_text(faculty_text, Y, v, idea)
  methods <- method_comparison(pr)
  cutoff <- cutoffs[[mode]]
  if (mode == "semantic") {
    pr$score <- pr$cosine
    fr$score <- fr$cosine
  }
  terms <- term_evidence(idea)
  check <- if (identical(original, idea)) idea_check(original, pr$score, cutoff, terms) else
    idea_check(original, pr$score, cutoff)
  chosen <- best(pr$score, passages$key, cutoff = cutoff)
  projects <- lapply(chosen, function(i) {
    p <- past[match(passages$id[i], past$id), ]
    c(list(id = p$id, titleOnly = p$placeholder, title = p$title, faculty = p$faculty, session = p$session,
           flutter = grepl("flutter", paste(p$title, p$description), ignore.case = TRUE),
           shared = shared_terms(p$id, check$terms), excerpt = passages$text[i]), evidence(pr, i))
  })
  people <- lapply(best(fr$score, research$name, cutoff = cutoff), function(i) {
    name <- research$name[i]
    works <- which(research$name == name & nzchar(research$url) & fr$score >= cutoff)
    works <- head(works[order(fr$score[works], decreasing = TRUE)], 2L)
    links <- lapply(works, function(j) list(title = research$text[j], url = research$url[j]))
    c(list(name = name, text = research$text[i], url = research$url[i],
           interests = faculty$topic_tags[match(name, faculty$faculty_name)],
           papers = sum(pub$faculty_name == name), links = links),
      evidence(fr, i))
  })
  list(projects = projects, people = people, methods = methods,
       terms = terms, check = check)
}
