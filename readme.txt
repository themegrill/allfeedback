=== AllFeedback – NPS Surveys & Customer Feedback Widget ===
Contributors:      themegrill
Tags:              feedback, surveys, nps, customer-feedback, survey-form
Requires at least: 6.5
Tested up to:      7.2
Requires PHP:      8.2
Stable tag:        1.4.1
License:           GPLv3 or later
License URI:       https://www.gnu.org/licenses/gpl-3.0.html

Collect customer feedback and NPS scores with a customizable survey widget — every response stored in your own WordPress database.

== Description ==

AllFeedback is a WordPress-native feedback and survey plugin that helps you listen to your visitors and customers, measure satisfaction, and act on real insights — without sending any feedback data to an external service. Build on-brand surveys in minutes with a drag-and-drop builder, show them with a polished widget, and review the results in a clean analytics dashboard.

Whether you want to track your Net Promoter Score, gather product feedback, collect bug reports, or simply ask visitors what they think, AllFeedback gives you everything you need right inside your WordPress admin.

https://www.youtube.com/watch?v=bHA2F97oX2o

= Why AllFeedback? =

* **Privacy-first by design.** Every response lives in your own WordPress database. No external accounts, no data shipped to a third-party service, no per-response pricing.
* **Beautiful out of the box.** A modern, responsive feedback widget that matches your brand with configurable colour, position, and behaviour.
* **Built for insight.** Turn raw responses into decisions with NPS scoring, response trends, completion rates, and device breakdowns.

= Powerful survey builder =

* Drag-and-drop survey builder with inline question editing and a live widget preview.
* Multi-page surveys with a progress indicator (dots, numbers, or a bar).
* Eight question types: Short Text, Long Text, Email (with address validation), Radio, Checkboxes, Star Rating, Scale, and NPS (0–10).
* Six ready-made templates to start fast: NPS Survey, General Feedback, Bug Report, Feature Request, Product Feedback, and Customer Research.
* Rich-text field labels and descriptions for clear, friendly questions.

= Smart display & targeting =

* Customizable feedback widget — set the colour, screen position, and display behaviour.
* Trigger and targeting settings to control when and where a survey appears, and whether it opens automatically or starts minimized until the visitor clicks the launcher.
* Show automatically toggle: turn it on for a floating widget on the pages you choose, or leave it off to make a survey embed-only.
* Embed a survey anywhere with the All Feedback Survey block or its shortcode.

= Analytics & response management =

* Analytics dashboard with NPS distribution, response trends over time, completion rate, and device breakdown.
* Browse, filter, search, and manage every response from one place.
* Mark responses as read so you always know what's new.
* Weekly email digest with responses, average score, completion rate, NPS breakdown, and a comparison with last week. Set the recipient, from name, and from email in Settings → Email.
* Import and export surveys from Tools → Import / Export.

= Privacy controls =

Both are in Settings → Advanced.

* Require consent shows a consent checkbox, with a link to your privacy policy, that visitors must tick before submitting.
* Disable User Details stops storing the IP address and User Agent with responses.

= Your data stays yours =

AllFeedback does not require an account and does not send your feedback data to any third-party service. Everything you collect is stored locally in your WordPress database, so you stay in full control and remain privacy-friendly by default.

== Installation ==

1. Upload the plugin files to the `/wp-content/plugins/allfeedback` directory, or install the plugin through the WordPress plugins screen.
2. Activate the plugin through the **Plugins** screen in WordPress.
3. Go to **All Feedback** in your WordPress admin dashboard.
4. Create your first survey from a ready-made template or build one from scratch.
5. Customize your feedback widget's colour, position, and display behaviour.
6. Set up targeting and trigger rules to control where and when your survey appears.

== Frequently Asked Questions ==

= Where is my feedback data stored? =

All feedback you collect stays in your own WordPress database. AllFeedback does not use any external account or third-party service to store responses.

= Does AllFeedback send any data to ThemeGrill? =

The usage sharing box in the setup wizard is ticked by default, and you can untick it before you finish setup. If you skip setup, usage sharing stays off in AllFeedback Free; it is on by default with AllFeedback Pro. You can also opt in through the installation notice, and change it at any time under AllFeedback → Settings → Advanced → Share usage data.

When enabled, AllFeedback sends your site URL, WordPress, PHP and AllFeedback versions, installation time, locale, theme details, active plugin list, license status, available Pro features, setup choices (template, widget position, brand color and whether setup was skipped), selected settings, and survey, response and session counts to api.themegrill.com. The usage report excludes survey questions, individual answers, email addresses, license keys and visitor IP addresses.

= What is NPS? =

NPS (Net Promoter Score) measures customer loyalty by asking how likely someone is to recommend you on a scale of 0–10. AllFeedback calculates the score automatically and visualises the distribution of promoters, passives, and detractors.

= Can I customize how the widget looks? =

Yes. You can configure the widget colour, screen position, and display behaviour from the global settings, and design multi-page surveys with the drag-and-drop builder and live preview.

= Can I add a survey to a specific page? =

Yes. Use the trigger and targeting settings to control where surveys appear, or place a survey anywhere on your site with the All Feedback Survey block or its shortcode.

= Where can I report bugs or request features? =

Please use the support forum on WordPress.org, or reach our team via live chat at https://themegrill.com/support.

== Screenshots ==

1. Analytics dashboard — NPS distribution, response trends over time, completion rate, and device breakdown.
2. All Forms — manage every survey from one list, with status, responses, and shortcodes.
3. Template library — start a new survey from six ready-made templates: NPS Survey, General Feedback, Bug Report, Feature Request, Product Feedback, and Customer Research.
4. Survey Builder — build multi-page surveys with a drag-and-drop editor and a live widget preview.
5. All Responses — browse, filter, and manage submitted responses across all surveys.
6. Global Settings — configure the widget colour, position, and display behaviour.

== Changelog ==

= 1.4.1 - 2026-12-19 =
* Tweak - Setup wizard improvements.
* Tweak - Update ThemeGrill SDK to 1.0.9.

= 1.4.0 - 2026-12-19 =
* Add - Place headings and explanatory text between survey questions.
* Add - Choose whether to share usage data during setup. Usage reports now include the PHP version, setup choices and whether setup was skipped.
* Add - Support respondent emails in AllFeedback Pro 1.1.0.
* Tweak - Show the AllFeedback Pro version next to the free version in the admin header when Pro is active.
* Tweak - Send a test email to a separate recipient from Settings → Email without changing your notification address.
* Fix - Respect changes to usage sharing and cancel pending reports when sharing is turned off.
* Fix - Refresh survey availability on cached pages after a license change.
* Fix - Show the configured side tab text and update the trigger icon in the survey widget.

= 1.3.1 - 2026-12-12 =
* Add - Optional anonymous usage data in Settings → Advanced, off by default on free-only sites. It never includes survey content or responses.
* Add - License tab in Settings, used by AllFeedback Pro.
* Add - Preview of AllFeedback Pro features (conditional logic, page exclusions, AI abilities and response export), shown locked.
* Add - Extension points for add-ons in survey targeting and on the Responses page.
* Add - Get Pro! link in the AllFeedback menu and Upgrade to Pro links on locked features.
* Fix - Security hardening.
* Fix - Embedded surveys and the widget showed a blank box and a spinner for a few seconds before the survey.
* Fix - Embedded surveys did not load for logged-in visitors on cached pages.
* Fix - Surveys did not load on pages cached before the update.
* Fix - Embed-only surveys could not be saved.
* Fix - Trashed surveys showed in the All status list.
* Fix - Builder preview did not show a page picked in the builder when a condition hid it.
* Fix - Responses count in All Forms did not go down after bulk-deleting responses.
* Fix - Widget label set in the builder did not show on the live widget.
* Fix - Number fields in survey settings could not be cleared with Backspace.
* Fix - Trashing a survey could fail on sites that block DELETE requests, and the error did not say why.
* Fix - A draft survey kept saying another survey targeted the same pages after that survey was trashed or deleted.
* Fix - Publishing a survey on a page that another survey excludes was blocked as a conflict.
* Tweak - Ask for confirmation before trashing a published survey.
* Tweak - Embedded surveys show a message to visitors outside the survey audience.

= 1.2.0 - 2026-12-10 =
* Add - Open automatically toggle so a survey can start minimized until the visitor clicks the launcher.
* Fix - Admins could not see a survey again after submitting it.
* Tweak - Tested up to WordPress 7.2.
* Tweak - Plugin description now matches the features that ship, including the weekly digest, question types, templates and the survey block.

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
