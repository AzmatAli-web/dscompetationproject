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
cat("All checks passed.\n")
