library(Matrix)
dir.create("output", showWarnings = FALSE)

# 1. Load the three CSVs, clean names, check keys and select department matches.
source("dataset.R")
# 2. Create the faculty data frame.
profiles <- data.frame(name = faculty$faculty_name, interests = clean(faculty$topic_tags))

# 3. Define research topics
topics <- c(
  "SDN" = "sdn|software defined network(s|ing)?|openflow|mininet|open vswitch",

  "Networks" = "(?<!neural )network(s|ing)?|sdn|routing|openflow|wireless|switches|telecom|mpls",

  "Security" = "security|cybersecurity|cryptography|intrusion|malware|phishing|encryption",

  "Cloud" = "cloud|edge computing|distributed computing|data cent(er|re)s?|fog computing",

  "AI & ML" = "ai|ml|dl|artificial intelligence|machine learning|deep learning|neural|prediction|classification",

  "Language" = "nlp|language models?|natural language|llms?|chatbots?|speech|sentiment|rag",

  "Vision" = "vision|images?|video|facial|object detection|segmentation",

  "Data" = "data science|data mining|analytics|recommend(er|ation)|clustering|big data",

  "IoT" = "iot|internet of things|sensors?|embedded",

  "Software" = "software|testing|requirements|qa|programming|agile|erp",

  "Apps" = "web|apps?|android|flutter|mobile applications?|react|website",

  "Blockchain" = "blockchain|smart contracts?|distributed ledger"
)

# 4. Detect research topics
topic_text <- function(text) tolower(clean(gsub("[-_/]", " ", text)))
topic_pattern <- function(topic) paste0("\\b(", topic, ")\\b")

detect <- function(text) {
  text <- topic_text(text)

  result <- matrix(
    0,
    nrow = length(text),
    ncol = length(topics)
  )

  colnames(result) <- names(topics)

  for (i in seq_along(topics)) {

    pattern <- topic_pattern(topics[i])

    matched <- grepl(pattern, text, perl = TRUE)

    result[, i] <- as.numeric(matched)
  }

  return(result)
}

# Detect faculty interests and publication topics
tags <- detect(profiles$interests)
hits <- detect(pub$text)

# 5. Count publications
counts <- matrix(
  0,
  nrow = nrow(profiles),
  ncol = length(topics)
)

rownames(counts) <- profiles$name
colnames(counts) <- names(topics)

profiles$papers <- 0

for (i in seq_len(nrow(profiles))) {

  rows <- pub$faculty_name == profiles$name[i]

  profiles$papers[i] <- sum(rows)

  counts[i, ] <- colSums(hits[rows, , drop = FALSE])
}

# 6. Normalize data
normalized <- counts / pmax(1, profiles$papers)

# 7. Calculate weighted scores
# If a profile has no matched papers, do not treat missing evidence as negative.
interest_weight <- ifelse(profiles$papers > 0, 0.6, 1)
scores <- interest_weight * tags + (1 - interest_weight) * normalized

rownames(scores) <- profiles$name

# 8. Convert scores into binary values
binary <- ifelse(scores > 0, 1, 0)


# 9. Save CSV files
stopifnot(sum(profiles$papers) == nrow(pub), all(is.finite(scores)),
          all(scores >= 0 & scores <= 1), all(normalized >= 0 & normalized <= 1))
write.csv(counts, "output/counts.csv")
write.csv(data.frame(topic = names(topics), listed = colSums(tags),
                     faculty_with_papers_on_topic = colSums(counts > 0),
                     faculty_with_any_evidence = colSums(binary)),
          "output/topic_summary.csv", row.names = FALSE)
audit <- c(project_rows = nrow(past), test_rows = sum(!past$active),
           distinct_active_titles = length(unique(past$key[past$active])),
           attachment_only_descriptions = sum(past$placeholder),
           faculty = nrow(profiles), faculty_without_matched_works = sum(profiles$papers == 0),
           publication_rows = nrow(papers), distinct_works = length(unique(pub$work_id)),
           faculty_work_pairs = nrow(pub), blank_title_pairs = sum(!nzchar(clean(pub$title))),
           blank_abstract_pairs = sum(!nzchar(clean(pub$abstract))))
write.csv(data.frame(metric = names(audit), value = unname(audit)),
          "output/data_quality.csv", row.names = FALSE)
write.csv(profiles, "output/profiles.csv", row.names = FALSE)

write.csv(normalized, "output/normalized.csv")

write.csv(scores, "output/scores.csv")

write.csv(binary, "output/binary.csv")

# 10. Generate heatmap
png(
  "output/heatmap.png",
  width = 1500,
  height = 2050,
  res = 145
)

par(mar = c(6, 13, 4, 1))

n <- nrow(scores)

colors <- colorRampPalette(
  c("#f1f5f9", "#75d4bd", "#00655e", "#112f43")
)(101)

image(
  seq_along(topics),
  1:n,
  t(scores[n:1, , drop = FALSE]),
  col = colors,
  axes = FALSE,
  xlab = "",
  ylab = "",
  zlim = c(0, 1)
)

axis(
  1,
  seq_along(topics),
  names(topics),
  las = 2,
  tick = FALSE,
  cex.axis = 0.86
)

axis(
  2,
  1:n,
  rev(profiles$name),
  las = 2,
  tick = FALSE,
  cex.axis = 0.76
)

title("Faculty Research Topics", line = 2)

mtext(
  "Interest and publication evidence  |  Light: 0    Dark: 1",
  side = 3,
  line = 0.6
)

invisible(dev.off())

# 11. Create sparse matrix
sparse <- Matrix(binary, sparse = TRUE)


invisible(writeMM(sparse, "output/topics.mtx"))

# 12. Display summary
cat("Faculty:", n, "\n")
cat("Publications:", length(unique(pub$work_id)), "\n")
cat("Nonzero entries:", nnzero(sparse), "\n")
cat("Analysis completed successfully\n")
