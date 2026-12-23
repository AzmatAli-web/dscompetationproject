# Use the same topic dictionary and word boundaries as the faculty heatmap.
# A title can recur in another year or match several independent topics.
project_trends <- function(projects) {
  rows <- projects[projects$active, , drop = FALSE]
  session <- clean(rows$session)
  year <- ifelse(grepl("^(.* )?[0-9]{4}$", session),
                 sub("^.*([0-9]{4})$", "\\1", session), "Undated")
  years <- sort(unique(year))
  titles <- topic_text(rows$title)
  descriptions <- topic_text(ifelse(rows$placeholder, "", rows$description))

  # Match fields separately so adjoining words across the field boundary
  # cannot create a phrase such as "machine learning".
  columns <- lapply(years, function(y) {
    ids <- which(year == y)
    keys <- unique(rows$key[ids])
    described <- rows$key[ids[!rows$placeholder[ids]]]
    cells <- lapply(seq_along(topics), function(j) {
      pattern <- topic_pattern(topics[j])
      heading <- regexpr(pattern, titles[ids], perl = TRUE)
      body <- regexpr(pattern, descriptions[ids], perl = TRUE)
      # Filter before deduplication so a later record can provide the evidence.
      keep <- which(heading > 0 | body > 0)
      keep <- keep[!duplicated(rows$key[ids[keep]])]
      matches <- lapply(keep, function(k) {
        i <- ids[k]
        in_title <- heading[k] > 0
        hit <- if (in_title) heading else body
        text <- if (in_title) titles[i] else descriptions[i]
        term <- substr(text, hit[k], hit[k] + attr(hit, "match.length")[k] - 1L)
        list(id = rows$id[i], term = term, inTitle = in_title)
      })
      list(count = length(matches), matches = matches)
    })
    list(year = y, total = length(keys), titleOnly = length(setdiff(keys, described)),
         cells = cells)
  })
  # Keep the payload small. Matches reference the original project by ID.
  records <- rows[, c("id", "title", "session", "faculty", "placeholder")]
  list(topics = as.list(names(topics)), years = columns, records = records)
}
