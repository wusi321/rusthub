import unittest

from collector.classifier import (classify, infer_platforms,
                                  infer_project_type, infer_replaces,
                                  infer_rust_usage)


class TestClassify(unittest.TestCase):
    def test_terminal_search_tool(self):
        cats, subs = classify("ripgrep", "A line-oriented search tool that recursively searches",
                              ["cli", "grep", "search-tool"], "BurntSushi/ripgrep")
        self.assertIn("terminal-cli", cats)

    def test_database(self):
        cats, subs = classify("surrealdb", "A scalable distributed database",
                              ["database", "sql"])
        self.assertEqual(cats[0], "database-storage")
        self.assertIn("databases", subs)

    def test_search_engine_is_database_storage(self):
        cats, _ = classify("tantivy", "Full-text search engine library",
                           ["search-engine", "full-text-search"])
        self.assertIn("database-storage", cats)

    def test_operating_system(self):
        cats, subs = classify("redox", "A Rust operating system",
                              ["operating-system", "kernel"])
        self.assertEqual(cats[0], "system-os")

    def test_web_framework(self):
        cats, _ = classify("axum", "Ergonomic web framework built with Tokio",
                           ["web-framework", "async"])
        self.assertIn("web-backend", cats)

    def test_editor_is_developer_tools(self):
        cats, _ = classify("helix", "A post-modern modal text editor",
                           ["text-editor", "editor"])
        self.assertIn("developer-tools", cats)

    def test_unknown_returns_empty(self):
        cats, subs = classify("mystery", "does things", [])
        self.assertEqual((cats, subs), ([], []))

    def test_at_most_two_categories(self):
        cats, _ = classify("x", "database http terminal editor kernel gui",
                           ["database", "http", "terminal", "editor", "kernel", "gui"])
        self.assertLessEqual(len(cats), 2)


class TestInference(unittest.TestCase):
    def test_known_replaces(self):
        self.assertEqual(infer_replaces("BurntSushi/ripgrep"), ["grep"])
        self.assertEqual(infer_replaces("unknown/thing"), [])

    def test_project_type(self):
        self.assertEqual(infer_project_type("sharkdp/fd"), "alternative")
        self.assertEqual(infer_project_type("a/b", "a rewrite of foo"), "rewrite")
        self.assertEqual(infer_project_type("a/b", "something new"), "unknown")

    def test_rust_usage(self):
        self.assertEqual(infer_rust_usage("Rust"), "pure-rust")
        self.assertEqual(infer_rust_usage("Python", ["rust"]), "rust-core")
        self.assertEqual(infer_rust_usage("Go"), "unknown")

    def test_platforms(self):
        self.assertEqual(infer_platforms(["linux", "macos"]), ["linux", "macos"])
        self.assertEqual(infer_platforms(["cross-platform"]),
                         ["linux", "windows", "macos"])
        self.assertEqual(infer_platforms([]), [])


if __name__ == "__main__":
    unittest.main()
