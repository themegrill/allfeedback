=== AllFeedback ===
Contributors:      themegrill
Tags:              feedback, surveys, nps, customer-feedback, survey-form
Requires at least: 6.5
Tested up to:      7.2
Requires PHP:      8.2
Stable tag:        1.2.0
License:           GPLv3 or later
License URI:       https://www.gnu.org/licenses/gpl-3.0.html

Collect customer feedback and NPS scores with a customizable survey widget — every response stored in your own WordPress database.

== Description ==

AllFeedback is a WordPress-native feedback and survey plugin that helps you listen to your visitors and customers, measure satisfaction, and act on real insights — without sending any feedback data to an external service. Build on-brand surveys in minutes with a drag-and-drop builder, show them with a polished widget, and review the results in a clean analytics dashboard.

Whether you want to track your Net Promoter Score, gather product feedback, run a bug-report form, or simply ask visitors what they think, AllFeedback gives you everything you need right inside your WordPress admin.

https://www.youtube.com/watch?v=bHA2F97oX2o

= Why AllFeedback? =

* **Privacy-first by design.** Every response lives in your own WordPress database. No external accounts, no data shipped to a third-party service, no per-response pricing.
* **Beautiful out of the box.** A modern, responsive feedback widget that matches your brand with configurable colour, position, and behaviour.
* **Built for insight.** Turn raw responses into decisions with NPS scoring, response trends, completion rates, and device breakdowns.

= Powerful form builder =

* Drag-and-drop, multi-step form builder with a live widget preview.
* 7+ question types covering ratings, NPS (0–10), multiple choice, and free-text answers.
* Ready-made templates to start fast — NPS, General Feedback, Bug Report, and more.
* Rich-text field labels and descriptions for clear, friendly questions.

= Smart display & targeting =

* Customizable feedback widget — set the colour, screen position, and display behaviour.
* Trigger and targeting settings to control when and where a survey appears.
* Shortcode support to embed a form anywhere on your site.

= Analytics & response management =

* Analytics dashboard with NPS distribution, response trends over time, completion rate, and device breakdown.
* Browse, filter, search, and manage every response from one place.
* Mark responses as read so you always know what's new.
* Email notifications so you never miss a fresh submission.

= Your data stays yours =

AllFeedback does not require an account and does not send your feedback data to any third-party service. Everything you collect is stored locally in your WordPress database, so you stay in full control and remain privacy-friendly by default.

== Installation ==

1. Upload the plugin files to the `/wp-content/plugins/allfeedback` directory, or install the plugin through the WordPress plugins screen.
2. Activate the plugin through the **Plugins** screen in WordPress.
3. Go to **All Feedback** in your WordPress admin dashboard.
4. Create your first feedback form from a ready-made template or build one from scratch.
5. Customize your feedback widget's colour, position, and display behaviour.
6. Set up targeting and trigger rules to control where and when your survey appears.

== Frequently Asked Questions ==

= Where is my feedback data stored? =

All feedback you collect stays in your own WordPress database. AllFeedback does not use any external account or third-party service to store responses.

= What is NPS? =

NPS (Net Promoter Score) measures customer loyalty by asking how likely someone is to recommend you on a scale of 0–10. AllFeedback calculates the score automatically and visualises the distribution of promoters, passives, and detractors.

= Can I customize how the widget looks? =

Yes. You can configure the widget colour, screen position, and display behaviour from the global settings, and design multi-step forms with the drag-and-drop builder and live preview.

= Can I add a survey to a specific page? =

Yes. Use the trigger and targeting settings to control where surveys appear, or place a form anywhere on your site using its shortcode.

= Where can I report bugs or request features? =

Please use the support forum on WordPress.org, or reach our team via live chat at https://themegrill.com/support.

== Screenshots ==

1. Analytics dashboard — NPS distribution, response trends over time, completion rate, and device breakdown.
2. All Forms — manage every feedback form from one list, with status, responses, and shortcodes.
3. Template library — start a new form from ready-made templates (NPS, General Feedback, Bug Report, and more).
4. Form Builder — build multi-step forms with a drag-and-drop editor and a live widget preview.
5. All Responses — browse, filter, and manage submitted responses across all forms.
6. Global Settings — configure the widget colour, position, and display behaviour.

== Changelog ==

= 1.2.0 - 2026-12-10 =
* Add - Open automatically toggle so a survey can start minimized until the visitor clicks the launcher.
* Fix - Admins could not see a survey again after submitting it.
* Tweak - Tested up to WordPress 7.2.

= 1.1.0 - 2026-11-28 =
* Add - Email question type with built-in email address validation.
* Add - Import and export surveys from Tools > Import / Export.
* Add - Show automatically toggle so a survey can be embed-only.
* Add - Surveys go offline when the add-on features they use are inactive.
* Add - Extension points for add-ons in the survey builder, widget and settings.
* Tweak - Survey builder now supports pages, inline question editing and live preview.
* Tweak - Add-on settings sections now save with the main Settings Save button.
* Tweak - Removed the scroll progress bar from the survey builder tabs.
* Fix - Unsafe HTML in question labels could run scripts in the survey widget.
* Fix - Analytics endpoint accepted events for any survey without a per-visitor limit.
* Fix - Pages containing the survey block crashed with a critical error.
* Fix - Inactive surveys blocked publishing another survey on the same pages.
* Fix - Page targeting search matched page content instead of only page titles.
* Fix - Page targeting search returned no pages when another plugin changed the query.
* Fix - Field list showed raw CSS when a question label contained a style tag.
* Fix - Builder and preview disagreed on empty pages and after Reset.
* Fix - Submit button appeared before an answer that reveals later pages.
* Fix - Bulk deleting log files from the Logs screen always failed.
* Fix - Survey settings filter for add-ons did not run when a survey was updated.

= 1.0.0 - 2026-06-22 =
* Initial release.
