# Keep vector row order identical during rebuilding and search.
source("dataset.R")
parts <- lapply(which(past$active), function(i) {
  texts <- past$title[i]
  if (!past$placeholder[i]) {
    words <- strsplit(clean(past$description[i]), " ", fixed = TRUE)[[1]]
    starts <- seq(1, max(1, length(words) - 16), by = 52)
    windows <- vapply(starts, function(j) {
      paste(words[j:min(length(words), j + 67)], collapse = " ")
    }, character(1))
    texts <- c(texts, windows)
  }
  data.frame(id = past$id[i], kind = c("title", rep("description", length(texts) - 1)),
             text = texts)
})
passages <- do.call(rbind, parts)
passages$key <- past$key[match(passages$id, past$id)]
research <- rbind(data.frame(name = faculty$faculty_name, text = faculty$topic_tags, url = ""),
                  data.frame(name = pub$faculty_name, text = pub$title, url = pub$work_id))
research <- research[nzchar(clean(research$text)), , drop = FALSE]

if (sys.nframe() == 0L) {
  jsonlite::write_json(passages, "data/passages.json")
  jsonlite::write_json(research, "data/research.json")
}
