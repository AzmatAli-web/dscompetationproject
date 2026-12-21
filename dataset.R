# Shared data preparation. Preserve literal "NA" and read English text as UTF-8.
read_dataset <- function(file, fields) {
  d <- read.csv(file.path("data", file), fileEncoding = "UTF-8-BOM",
                na.strings = NULL, stringsAsFactors = FALSE, check.names = FALSE,
                colClasses = "character")
  missing <- setdiff(fields, names(d))
  if (length(missing)) stop(file, " is missing: ", paste(missing, collapse = ", "))
  if (!nrow(d)) stop(file, " is empty")
  d
}

clean <- function(x) trimws(gsub("[[:space:]]+", " ", x))

require_values <- function(x, field, unique = FALSE) {
  if (anyNA(x) || any(!nzchar(clean(x)))) stop("Missing ", field)
  if (unique && anyDuplicated(x)) stop("Duplicate ", field)
}

faculty <- read_dataset("Faculty55.csv", c("faculty_name", "topic_tags"))
papers <- read_dataset("Publications.csv", c("faculty_name", "work_id", "status", "title", "abstract"))
past <- read_dataset("PastProjects.csv", c("id", "title", "faculty", "session", "description"))
faculty$faculty_name <- clean(faculty$faculty_name)
papers$faculty_name <- clean(papers$faculty_name)
papers$work_id <- trimws(papers$work_id)
past$id <- trimws(past$id)
require_values(faculty$faculty_name, "faculty name", TRUE)
require_values(past$id, "project ID", TRUE)
require_values(past$title, "project title")

# Filter before deduplicating. A rejected row must never hide an accepted one.
pub <- papers[trimws(papers$status) == "department_match", , drop = FALSE]
require_values(pub$work_id, "publication ID")
if (!all(pub$faculty_name %in% faculty$faculty_name)) stop("Unmatched publication owner")
pub <- pub[!duplicated(pub[c("faculty_name", "work_id")]), , drop = FALSE]
pub$text <- clean(paste(pub$title, pub$abstract))

# Preserve the original listings, but group repeated titles and exclude the test row.
title_key <- function(x) tolower(clean(x))
past$key <- title_key(past$title)
past$active <- past$key != "spring 20 test project"
past$placeholder <- grepl("^(please see |see |description in )?(file )?attach(ed|ement)( file| document)?[.]?$",
                          title_key(past$description)) | !nzchar(clean(past$description))
