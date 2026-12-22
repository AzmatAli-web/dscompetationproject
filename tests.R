# Run from the project root. No network or testing framework required.
source("analysis.R")
source("search.R")
stopifnot(ncol(scores) == 12, nrow(scores) == nrow(faculty),
          sum(binary) == nnzero(sparse), all(as.matrix(readMM("output/topics.mtx")) == binary),
          all(normalized[profiles$papers == 0, ] == 0),
          all(detect("neural networks")[, "Networks"] == 0),
          all(detect("machine-learning")[, "AI & ML"] == 1),
          all(nzchar(trimws(research$text))),
          !any(past$id[!past$active] %in% passages$id),
          !any(past$id[past$placeholder] %in% passages$id[passages$kind == "description"]),
          !anyDuplicated(pub[c("faculty_name", "work_id")]))
stopifnot(identical(best(c(.5, .9, .7, .05), c("A", "A", "B", "C")), c(2L, 3L)),
          length(best(c(.1, .09), c("A", "B"))) == 0)
must_fail <- function(expr) stopifnot(inherits(try(force(expr), silent = TRUE), "try-error"))
must_fail(unit_vector(numeric(384)))
must_fail(unit_vector(rep(Inf, 384)))
must_fail(unit_vector(1:383))
must_fail(unit_vector(matrix(1, 384)))
must_fail(semantic_search(" ", X[1, ]))
must_fail(semantic_search("test", X[1, ], "other"))
must_fail(load_vectors("data/vectors.bin", nrow(X) - 1))
stopifnot(identical(canonical("Auto-marking, systems!"), "grading systems"))
for (mode in c("hybrid", "semantic")) {
  result <- semantic_search(passages$text[1], X[1, ] * 3, mode)
  stopifnot(result$projects[[1]]$title == passages$text[1],
            length(result$people) <= 5, length(result$projects) <= 5,
            !anyDuplicated(vapply(result$projects, function(r) title_key(r$title), "")),
            !anyDuplicated(vapply(result$people, function(r) r$name, "")))
}


# The atlas represents each faculty member once, including identical interests.
atlas <- interest_map()
members <- unlist(lapply(atlas$points, function(p) unlist(p$names)))
stopifnot(setequal(members, faculty$faculty_name), length(members) == nrow(faculty),
          is.finite(atlas$variance), atlas$variance > 0, atlas$variance <= 1)
for (point in atlas$points) {
  neighbors <- vapply(point$near, function(n) n$id, integer(1))
  similarities <- vapply(point$near, function(n) n$cosine, numeric(1))
  stopifnot(!point$id %in% neighbors, !anyDuplicated(neighbors), all(diff(similarities) <= 0))
}
terms <- term_evidence("grading grading Flutter zzunknownword")
stopifnot(length(terms) == 3, terms[[3]]$count == 0, length(terms[[3]]$records) == 0)
for (t in terms) {
  ids <- unlist(t$records) + 1L
  stopifnot(t$count == length(unique(catalog$key[ids])),
            all(vapply(record_tokens[ids], function(x) t$term %in% x, logical(1))))
}
stopifnot(length(term_evidence("the and a system")) == 0)
for (method in result$methods) {
  stopifnot(length(method) <= 3, !anyDuplicated(vapply(method, function(r) r$title, "")))
}
source("evaluate.R")
evaluation <- evaluate_search()
mini <- subset(evaluation$metrics, method == "MiniLM")
stopifnot(length(evaluation$misses) == round(mini$queries * (1 - mini$hit_at_5)),
          all(vapply(evaluation$misses, function(m) m$position > 5 && m$retrieved != m$expected,
                     logical(1))))

# Shuffling must preserve both rankings and keep identifying fields out of cards.
for (i in c(1L, 2L, 5L)) {
  idea <- research$text[i]
  study <- blind_study(idea, Y[i, ])
  parts <- rank_text(faculty_text, Y, Y[i, ], idea)
  stopifnot(length(study$cards) %in% 3:6,
            setequal(unlist(study$ranks), seq_along(study$cards) - 1L))
  for (method in names(study$ranks)) {
    ids <- study$ranks[[method]] + 1L
    values <- if (method == "MiniLM") parts$cosine else parts$score
    expected <- research$name[best(values, research$name, 3L, -Inf)]
    stopifnot(length(ids) == 3L, !anyDuplicated(ids))
    for (j in seq_along(ids)) {
      card <- study$cards[[ids[j]]]
      stopifnot(identical(names(card), c("interests", "titles")),
                card$interests == faculty$topic_tags[match(expected[j], faculty$faculty_name)],
                all(unlist(card$titles) %in% research$text[research$name == expected[j]]))
    }
  }
}
must_fail(blind_study(" ", Y[1, ]))
must_fail(blind_study("networking", numeric(384)))
cat("All checks passed.\n")
