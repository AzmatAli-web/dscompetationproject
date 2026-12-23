# Run from the repository root, or use Source on this script in RStudio.
path <- tryCatch(sys.frame(1)$ofile, error = function(e) NULL)
if (is.null(path)) path <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
if (length(path) && !is.na(path) && file.exists(path)) setwd(dirname(normalizePath(path)))

needed <- c("Matrix", "jsonlite", "httpuv")
missing <- setdiff(needed, rownames(installed.packages()))
if (length(missing)) install.packages(missing, repos = "https://cloud.r-project.org")
for (pkg in needed) {
  if (!requireNamespace(pkg, quietly = TRUE)) stop("Please install the R package ", pkg)
}
source("analysis.R")
source("search.R")
source("evaluate.R")
source("trends.R")

read_bytes <- function(file) readBin(file, "raw", n = file.size(file))
parts <- sort(list.files("model", pattern = "^mini[.]onnx[.]part[0-9]+$", full.names = TRUE))
model <- do.call(c, lapply(parts, read_bytes))
files <- c("/" = "web/index.html", "/app.js" = "web/app.js", "/heatmap.png" = "output/heatmap.png",
           "/DMSans_400Regular.ttf" = "web/DMSans_400Regular.ttf", "/DMSans_700Bold.ttf" = "web/DMSans_700Bold.ttf",
           "/ort.wasm.min.js" = "web/ort.wasm.min.js", "/embed.js" = "web/embed.js",
           "/vocab.txt" = "web/vocab.txt", "/ort-wasm-simd.wasm" = "web/ort-wasm-simd.wasm",
           "/style.css" = "web/style.css")
types <- c("/" = "text/html; charset=utf-8", "/app.js" = "application/javascript",
           "/DMSans_400Regular.ttf" = "font/ttf", "/DMSans_700Bold.ttf" = "font/ttf",
           "/heatmap.png" = "image/png", "/ort.wasm.min.js" = "application/javascript",
           "/embed.js" = "application/javascript", "/vocab.txt" = "text/plain; charset=utf-8",
           "/ort-wasm-simd.wasm" = "application/wasm", "/style.css" = "text/css")
evaluation <- evaluate_search()
stats <- list(projects = length(unique(catalog$key)), faculty = nrow(faculty),
              catalog = catalog, trends = project_trends(past),
              atlas = interest_map(), benchmark = evaluation$metrics,
              misses = evaluation$misses,
              topics = data.frame(topic = names(topics), count = unname(colSums(binary))),
              titleOnly = sum(past$active & past$placeholder),
              works = length(unique(research$url[nzchar(research$url)])))

reply <- function(type, body, status = 200L)
  list(status = status, headers = list("Content-Type" = type, "X-Content-Type-Options" = "nosniff"),
       body = body)
json_reply <- function(x)
  reply("application/json; charset=utf-8", as.character(jsonlite::toJSON(x, auto_unbox = TRUE, null = "null")))

app <- list(call = function(req) {
  route <- req$PATH_INFO
  if (route %in% c("/match", "/study") && req$REQUEST_METHOD == "POST") {
    input <- req$rook.input$read(32769L)
    if (length(input) > 32768L) return(reply("text/plain", "Request too large", 413L))
    x <- tryCatch(jsonlite::parse_json(rawToChar(input), simplifyVector = TRUE), error = function(e) NULL)
    if (!is.list(x) || is.data.frame(x) || is.null(x$idea) || is.null(x$v))
      return(reply("text/plain", "Invalid input", 400L))
    mode <- if (is.null(x$mode)) "hybrid" else x$mode
    original <- if (is.null(x$original)) x$idea else x$original
    result <- tryCatch({
      if (route == "/study") blind_study(x$idea, x$v) else semantic_search(x$idea, x$v, mode, original)
    }, error = function(e) NULL)
    if (is.null(result)) return(reply("text/plain", "Invalid idea or embedding", 400L))
    return(json_reply(result))
  }
  if (req$REQUEST_METHOD != "GET") return(reply("text/plain", "Method not allowed", 405L))
  if (route == "/stats") return(json_reply(stats))
  if (route == "/mini.onnx") return(reply("application/octet-stream", model))
  if (!route %in% names(files)) return(reply("text/plain", "Missing page", 404L))
  reply(types[[route]], read_bytes(files[[route]]))
})

port <- as.integer(Sys.getenv("FYP_PORT", "8080"))
if (is.na(port) || port < 1 || port > 65535) stop("Invalid FYP_PORT")
cat(sprintf("Open http://127.0.0.1:%d in your browser. Press Ctrl+C to stop.\n", port))
httpuv::runServer("127.0.0.1", port, app)
