# Convert Markdown on standard input to HTML with kramdown's GFM parser, as Jekyll does on GitHub Pages.
require "kramdown"
require "kramdown-parser-gfm"

puts Kramdown::Document.new($stdin.read, input: "GFM", hard_wrap: false).to_html
