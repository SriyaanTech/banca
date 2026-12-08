-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 23, 2026 at 01:08 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.1.25

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `banca`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(100) NOT NULL,
  `role` enum('superadmin','admin','staff') NOT NULL DEFAULT 'admin',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admins`
--

INSERT INTO `admins` (`id`, `name`, `email`, `password_hash`, `role`, `created_at`) VALUES
(1, 'Admin', 'admin@gmail.com', '$2a$10$/9ybH9KzuqXPWDz6DBiTROGbEXYf8MqHYiLxa0mPl57fCUqVzsqYK', 'superadmin', '2026-11-23 10:32:18');

-- --------------------------------------------------------

--
-- Table structure for table `banca_backup_banners_pre_redesign`
--

CREATE TABLE `banca_backup_banners_pre_redesign` (
  `id` int(10) UNSIGNED NOT NULL,
  `label` varchar(60) DEFAULT NULL,
  `title` varchar(190) NOT NULL,
  `link_text` varchar(60) DEFAULT NULL,
  `link_url` varchar(300) DEFAULT NULL,
  `style` enum('saffron','dark','light') NOT NULL DEFAULT 'saffron',
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `banca_backup_banners_pre_redesign`
--

INSERT INTO `banca_backup_banners_pre_redesign` (`id`, `label`, `title`, `link_text`, `link_url`, `style`, `sort_order`, `active`) VALUES
(1, 'UNDER ₹99', 'Greeting cards for every budget', 'Shop now →', '/greeting-cards?max=99', 'saffron', 1, 1),
(2, 'FESTIVAL SPECIALS', 'Diwali, Rakhi, Holi & more', 'Explore →', '/greeting-cards?cat=festival', 'dark', 2, 1),
(3, 'PERSONALISED', 'Add their name and your own message', 'Create a card →', '/greeting-cards?personal=1', 'light', 3, 1);

-- --------------------------------------------------------

--
-- Table structure for table `banca_backup_pages_pre_redesign`
--

CREATE TABLE `banca_backup_pages_pre_redesign` (
  `id` int(10) UNSIGNED NOT NULL,
  `slug` varchar(80) NOT NULL,
  `title` varchar(190) NOT NULL,
  `meta_description` varchar(300) DEFAULT NULL,
  `body` mediumtext NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `banca_backup_pages_pre_redesign`
--

INSERT INTO `banca_backup_pages_pre_redesign` (`id`, `slug`, `title`, `meta_description`, `body`, `updated_at`) VALUES
(1, 'about-us', 'About Us', 'About Banca Services — gift cards, greeting cards and utility service information.', '<h2>Who we are</h2><p>Banca Services helps people celebrate and stay on top of everyday payments. We sell digital and physical gift cards and personalised greeting cards, and we publish clear information on bill payments and prepaid recharges.</p>\r\n<h2>Our vision</h2><p>[VISION STATEMENT]</p>\r\n<h2>Our mission</h2><p>[MISSION STATEMENT]</p>\r\n<h2>Our objectives</h2><ul><li>[OBJECTIVE 1]</li><li>[OBJECTIVE 2]</li><li>[OBJECTIVE 3]</li></ul>\r\n<h2>What we offer</h2><ul><li><b>Gift cards</b> — e-gift cards delivered by email and printed cards shipped to your door.</li><li><b>Greeting cards</b> — cards for every occasion, with the recipient\'s name and your message.</li><li><b>Utility services</b> — information on electricity, water and gas bill payment and mobile recharge.</li></ul>\r\n<h2>Why choose us</h2><ul><li>Secure online payments through Razorpay and SabPaisa.</li><li>Fast email delivery for digital gift cards.</li><li>Personal touches on every greeting card.</li><li>Friendly support and easy order tracking.</li></ul>', '2026-11-23 10:30:49'),
(2, 'utility-services', 'Utility Services', 'Information on bill payment and prepaid recharge services from Banca Services.', '<p>Banca Services provides information about bill payment and prepaid recharge services. <b>Bill payments and recharges are not processed on this website.</b></p>\r\n<div class=\"info-cards\"><a href=\"/bill-payment\"><b>Bill Payment</b><span>Electricity, water, gas and other bills</span></a><a href=\"/prepaid-recharge\"><b>Prepaid Recharge</b><span>Mobile prepaid recharge and supported operators</span></a></div>', '2026-11-23 10:30:49'),
(3, 'bill-payment', 'Bill Payment', 'Electricity, water and gas bill payment information, FAQs and support from Banca Services.', '<p class=\"note\">This page is for information only. Bill payments are not processed on this website.</p>\r\n<h2 id=\"electricity\">Electricity bill payment</h2><p>[HOW ELECTRICITY BILL PAYMENT WORKS — supported boards, documents needed, timelines]</p>\r\n<h2 id=\"water\">Water bill payment</h2><p>[HOW WATER BILL PAYMENT WORKS]</p>\r\n<h2 id=\"gas\">Gas bill payment</h2><p>[HOW GAS BILL PAYMENT WORKS — piped and cylinder]</p>\r\n<h2 id=\"other\">Other bill categories</h2><p>[OTHER SUPPORTED CATEGORIES — subject to confirmation]</p>\r\n<h2>Instructions</h2><ol><li>[STEP 1]</li><li>[STEP 2]</li><li>[STEP 3]</li></ol>\r\n<h2>FAQs</h2><details><summary>Can I pay my bill on this website?</summary><p>No. This page explains the service; payments are made through [WHERE PAYMENTS ARE MADE].</p></details><details><summary>[QUESTION]</summary><p>[ANSWER]</p></details>\r\n<h2>Customer support</h2><p>Questions? <a href=\"/contact.html\">Contact us</a>.</p>', '2026-11-23 10:30:49'),
(4, 'prepaid-recharge', 'Prepaid Recharge', 'Mobile prepaid recharge information, supported operators and FAQs from Banca Services.', '<p class=\"note\">This page is for information only. Recharges are not processed on this website.</p>\r\n<h2>Mobile prepaid recharge</h2><p>[HOW PREPAID RECHARGE WORKS]</p>\r\n<h2>Supported operators</h2><p>[LIST OF OPERATORS — subject to confirmation]</p>\r\n<h2>Recharge information</h2><p>[PLANS, VALIDITY, TIMELINES]</p>\r\n<h2>FAQs</h2><details><summary>Can I recharge on this website?</summary><p>No. This page explains the service; recharges are made through [WHERE RECHARGES ARE MADE].</p></details><details><summary>[QUESTION]</summary><p>[ANSWER]</p></details>\r\n<h2>Customer support</h2><p>Questions? <a href=\"/contact.html\">Contact us</a>.</p>', '2026-11-23 10:30:49'),
(5, 'privacy-policy', 'Privacy Policy', 'How Banca Services collects, uses and protects your information.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p>\r\n<h2>Information we collect</h2><p>Name, email, phone number and delivery address when you place an order or send an enquiry; recipient name and email for gift deliveries; payment status (card and UPI details are handled by our payment partners, not stored by us).</p>\r\n<h2>How we use it</h2><p>To process and deliver orders, send gift cards and order updates, answer enquiries and meet legal obligations.</p>\r\n<h2>How we store and share it</h2><p>[STORAGE, RETENTION PERIOD, SHARING WITH PAYMENT/DELIVERY PARTNERS]</p>\r\n<h2>Your rights</h2><p>[ACCESS, CORRECTION, DELETION — and how to request them]</p>\r\n<h2>Contact</h2><p>[GRIEVANCE OFFICER / EMAIL]</p>', '2026-11-23 10:30:49'),
(6, 'terms-and-conditions', 'Terms & Conditions', 'Terms for using the Banca Services website and buying products.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><h2>Using this website</h2><p>[WEBSITE USAGE TERMS]</p><h2>Purchases</h2><p>[PURCHASE CONDITIONS, PRICING, ORDER ACCEPTANCE]</p><h2>Responsibilities</h2><p>[CUSTOMER AND COMPANY RESPONSIBILITIES]</p><h2>Governing law</h2><p>[JURISDICTION]</p>', '2026-11-23 10:30:49'),
(7, 'cookie-policy', 'Cookie Policy', 'How Banca Services uses cookies and browser storage.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><p>This website stores your cart in your browser so it is kept between visits. If analytics is enabled, Google Analytics sets cookies to measure visits. [CONSENT DETAILS]</p>', '2026-11-23 10:30:49'),
(8, 'disclaimer', 'Disclaimer', 'Disclaimer for the Banca Services website.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><p>Utility service pages are for information only; bill payments and recharges are not processed on this website. [FURTHER DISCLAIMER]</p>', '2026-11-23 10:30:49'),
(9, 'shipping-delivery-policy', 'Shipping & Delivery Policy', 'Delivery timelines and charges for Banca Services orders.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><h2>Digital products</h2><p>E-gift cards and e-greeting cards are emailed after payment is confirmed, or on the date you choose.</p><h2>Physical products</h2><p>[DISPATCH TIME, DELIVERY TIMELINES, SERVICEABLE AREAS]</p><h2>Charges</h2><p>[SHIPPING FEE AND FREE-SHIPPING THRESHOLD]</p><h2>Responsibilities</h2><p>[DELIVERY RESPONSIBILITIES]</p>', '2026-11-23 10:30:49'),
(10, 'cancellation-policy', 'Cancellation Policy', 'How to cancel a Banca Services order.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><p>[WHEN ORDERS CAN BE CANCELLED, HOW TO REQUEST, DIGITAL GIFT CARDS ONCE SENT]</p>', '2026-11-23 10:30:49'),
(11, 'return-refund-policy', 'Return & Refund Policy', 'Returns and refunds at Banca Services.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><h2>Eligibility</h2><p>[REFUND ELIGIBILITY]</p><h2>Processing</h2><p>[REFUND TIMELINES AND METHOD]</p>', '2026-11-23 10:30:49'),
(12, 'payment-policy', 'Payment Policy', 'Accepted payment methods at Banca Services.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><p>We accept UPI, cards, net banking and wallets through Razorpay and SabPaisa. Cash on delivery may be available for printed items only. [FURTHER TERMS]</p>', '2026-11-23 10:30:49'),
(13, 'gift-card-terms', 'Gift Card Terms & Conditions', 'Validity, redemption and usage terms for Banca gift cards.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><h2>Validity</h2><p>[VALIDITY]</p><h2>Redemption</h2><p>[HOW TO REDEEM]</p><h2>Restrictions</h2><p>[USAGE RESTRICTIONS, NO CASH WITHDRAWAL, LOST CARDS]</p>', '2026-11-23 10:30:49'),
(14, 'greeting-card-purchase-policy', 'Greeting Card Purchase Policy', 'Terms for buying and personalising greeting cards.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><p>[PERSONALISATION, PRINTING, E-CARD DELIVERY, CONTENT GUIDELINES]</p>', '2026-11-23 10:30:49'),
(15, 'grievance-redressal', 'Contact & Grievance Redressal', 'How to raise a complaint with Banca Services.', '<p class=\"note\">Draft — to be reviewed and approved by Banca Services\' legal advisor before publication.</p><h2>Grievance officer</h2><p>Name: [NAME]<br>Email: [EMAIL]<br>Phone: [PHONE]<br>Address: [ADDRESS]</p><h2>Timelines</h2><p>[ACKNOWLEDGEMENT AND RESOLUTION TIMELINES]</p>', '2026-11-23 10:30:49');

-- --------------------------------------------------------

--
-- Table structure for table `banca_backup_settings_pre_redesign`
--

CREATE TABLE `banca_backup_settings_pre_redesign` (
  `id` tinyint(3) UNSIGNED NOT NULL DEFAULT 1,
  `store_name` varchar(120) NOT NULL DEFAULT 'Banca Services',
  `announcement` varchar(255) DEFAULT NULL,
  `hero_title` varchar(190) DEFAULT NULL,
  `hero_subtitle` varchar(400) DEFAULT NULL,
  `phone` varchar(40) DEFAULT NULL,
  `email` varchar(190) DEFAULT NULL,
  `address` varchar(400) DEFAULT NULL,
  `support_hours` varchar(120) DEFAULT NULL,
  `map_embed_url` varchar(1000) DEFAULT NULL,
  `facebook_url` varchar(300) DEFAULT NULL,
  `instagram_url` varchar(300) DEFAULT NULL,
  `x_url` varchar(300) DEFAULT NULL,
  `youtube_url` varchar(300) DEFAULT NULL,
  `ga4_id` varchar(40) DEFAULT NULL,
  `currency` char(3) NOT NULL DEFAULT 'INR',
  `free_shipping_above` int(10) UNSIGNED NOT NULL DEFAULT 499,
  `shipping_fee` int(10) UNSIGNED NOT NULL DEFAULT 49,
  `tax_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `cod_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `razorpay_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `razorpay_key_id` varchar(64) DEFAULT NULL,
  `razorpay_key_secret` varchar(128) DEFAULT NULL,
  `sabpaisa_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `banca_backup_settings_pre_redesign`
--

INSERT INTO `banca_backup_settings_pre_redesign` (`id`, `store_name`, `announcement`, `hero_title`, `hero_subtitle`, `phone`, `email`, `address`, `support_hours`, `map_embed_url`, `facebook_url`, `instagram_url`, `x_url`, `youtube_url`, `ga4_id`, `currency`, `free_shipping_above`, `shipping_fee`, `tax_percent`, `cod_enabled`, `razorpay_enabled`, `razorpay_key_id`, `razorpay_key_secret`, `sabpaisa_enabled`, `updated_at`) VALUES
(1, 'Banca Services', 'Instant e-gift cards by email · Personalised greeting cards', 'Gift cards and greeting cards for everyone on your list', 'Instant e-gift cards by email, and greeting cards with their name and your message.', '[PHONE]', '[EMAIL]', '[COMPANY ADDRESS]', 'Mon–Sat, 10am–7pm', NULL, NULL, NULL, NULL, NULL, NULL, 'INR', 499, 49, 0.00, 0, 0, NULL, NULL, 0, '2026-11-23 11:30:59');

-- --------------------------------------------------------

--
-- Table structure for table `banners`
--

CREATE TABLE `banners` (
  `id` int(10) UNSIGNED NOT NULL,
  `label` varchar(60) DEFAULT NULL,
  `title` varchar(190) NOT NULL,
  `link_text` varchar(60) DEFAULT NULL,
  `link_url` varchar(300) DEFAULT NULL,
  `style` enum('saffron','dark','light') NOT NULL DEFAULT 'saffron',
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `banners`
--

INSERT INTO `banners` (`id`, `label`, `title`, `link_text`, `link_url`, `style`, `sort_order`, `active`) VALUES
(1, 'PERSONAL MOMENTS', 'A greeting for every occasion', 'Explore greeting cards', '/greeting-cards', 'saffron', 1, 1),
(2, 'THOUGHTFUL CHOICES', 'Gift cards, their way', 'Browse gift cards', '/gift-cards', 'dark', 2, 1),
(3, 'FROM THE HEART', 'Add your own personal message', 'Explore personalised cards', '/greeting-cards?personal=1', 'light', 3, 1);

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` int(10) UNSIGNED NOT NULL,
  `type` enum('giftcard','greeting') NOT NULL,
  `slug` varchar(80) NOT NULL,
  `name` varchar(120) NOT NULL,
  `icon` varchar(60) DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `type`, `slug`, `name`, `icon`, `sort_order`) VALUES
(1, 'giftcard', 'e-gift-cards', 'E-Gift Cards', 'fa-envelope-open-text', 1),
(2, 'giftcard', 'physical-gift-cards', 'Physical Gift Cards', 'fa-gift', 2),
(3, 'greeting', 'birthday', 'Birthday', 'fa-cake-candles', 3),
(4, 'greeting', 'anniversary', 'Anniversary', 'fa-heart', 4),
(5, 'greeting', 'wedding', 'Wedding', 'fa-ring', 5),
(6, 'greeting', 'festival', 'Festival', 'fa-star', 6),
(7, 'greeting', 'congratulations', 'Congratulations', 'fa-trophy', 7),
(8, 'greeting', 'thank-you', 'Thank You', 'fa-hands-praying', 8),
(9, 'greeting', 'special-occasion', 'Special Occasion', 'fa-champagne-glasses', 9);

-- --------------------------------------------------------

--
-- Table structure for table `coupons`
--

CREATE TABLE `coupons` (
  `id` int(10) UNSIGNED NOT NULL,
  `code` varchar(40) NOT NULL,
  `type` enum('percent','flat') NOT NULL DEFAULT 'percent',
  `value` int(10) UNSIGNED NOT NULL,
  `min_order` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `coupons`
--

INSERT INTO `coupons` (`id`, `code`, `type`, `value`, `min_order`, `active`, `created_at`) VALUES
(1, 'WELCOME10', 'percent', 10, 499, 0, '2026-11-23 10:30:49'),
(2, 'FLAT50', 'flat', 50, 999, 0, '2026-11-23 10:30:49');

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `password_hash` varchar(100) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `customer_addresses`
--

CREATE TABLE `customer_addresses` (
  `id` int(10) UNSIGNED NOT NULL,
  `customer_id` int(10) UNSIGNED NOT NULL,
  `label` varchar(35) NOT NULL DEFAULT 'Home',
  `recipient_name` varchar(120) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `address` varchar(255) NOT NULL,
  `city` varchar(100) NOT NULL,
  `state` varchar(100) NOT NULL,
  `pin` varchar(10) NOT NULL,
  `landmark` varchar(190) DEFAULT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `customer_password_resets`
--

CREATE TABLE `customer_password_resets` (
  `id` int(10) UNSIGNED NOT NULL,
  `customer_id` int(10) UNSIGNED NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `gift_codes`
--

CREATE TABLE `gift_codes` (
  `id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `amount` int(10) UNSIGNED DEFAULT NULL COMMENT 'NULL = any value',
  `code` varchar(120) NOT NULL,
  `pin` varchar(60) DEFAULT NULL,
  `expires_on` date DEFAULT NULL,
  `status` enum('available','assigned','void') NOT NULL DEFAULT 'available',
  `order_item_id` int(10) UNSIGNED DEFAULT NULL,
  `assigned_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `gift_codes`
--

INSERT INTO `gift_codes` (`id`, `product_id`, `amount`, `code`, `pin`, `expires_on`, `status`, `order_item_id`, `assigned_at`, `created_at`) VALUES
(1, 1, NULL, 'TEST-1-1', '000137', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(2, 1, NULL, 'TEST-1-2', '000274', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(3, 1, NULL, 'TEST-1-3', '000411', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(4, 1, NULL, 'TEST-1-4', '000548', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(5, 1, NULL, 'TEST-1-5', '000685', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(6, 2, NULL, 'TEST-2-1', '000137', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(7, 2, NULL, 'TEST-2-2', '000274', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(8, 2, NULL, 'TEST-2-3', '000411', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(9, 2, NULL, 'TEST-2-4', '000548', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(10, 2, NULL, 'TEST-2-5', '000685', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(11, 3, NULL, 'TEST-3-1', '000137', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(12, 3, NULL, 'TEST-3-2', '000274', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(13, 3, NULL, 'TEST-3-3', '000411', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(14, 3, NULL, 'TEST-3-4', '000548', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(15, 3, NULL, 'TEST-3-5', '000685', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(16, 4, NULL, 'TEST-4-1', '000137', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(17, 4, NULL, 'TEST-4-2', '000274', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(18, 4, NULL, 'TEST-4-3', '000411', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(19, 4, NULL, 'TEST-4-4', '000548', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49'),
(20, 4, NULL, 'TEST-4-5', '000685', '2027-11-23', 'void', NULL, NULL, '2026-11-23 10:30:49');

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

CREATE TABLE `messages` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `subject` varchar(190) DEFAULT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_no` varchar(20) NOT NULL,
  `status` enum('Pending','Paid','Processing','Shipped','Delivered','Cancelled') NOT NULL DEFAULT 'Pending',
  `payment_method` enum('cod','razorpay','sabpaisa') NOT NULL,
  `payment_status` enum('unpaid','paid','failed','refunded') NOT NULL DEFAULT 'unpaid',
  `refund_status` enum('none','requested','processing','refunded') NOT NULL DEFAULT 'none',
  `razorpay_order_id` varchar(64) DEFAULT NULL,
  `razorpay_payment_id` varchar(64) DEFAULT NULL,
  `sabpaisa_txn_id` varchar(40) DEFAULT NULL,
  `sabpaisa_ref` varchar(64) DEFAULT NULL,
  `customer_name` varchar(120) NOT NULL,
  `customer_id` int(10) UNSIGNED DEFAULT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `pin` varchar(10) DEFAULT NULL,
  `landmark` varchar(190) DEFAULT NULL,
  `needs_shipping` tinyint(1) NOT NULL DEFAULT 0,
  `courier_name` varchar(120) DEFAULT NULL,
  `tracking_no` varchar(120) DEFAULT NULL,
  `subtotal` int(10) UNSIGNED NOT NULL,
  `discount` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `coupon_code` varchar(40) DEFAULT NULL,
  `shipping` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `tax` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `total` int(10) UNSIGNED NOT NULL,
  `admin_note` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED DEFAULT NULL,
  `type` enum('giftcard','greeting') NOT NULL,
  `name` varchar(190) NOT NULL,
  `amount` int(10) UNSIGNED DEFAULT NULL COMMENT 'gift card face value',
  `unit_price` int(10) UNSIGNED NOT NULL,
  `qty` int(10) UNSIGNED NOT NULL,
  `delivery` enum('digital','physical') NOT NULL,
  `recipient_name` varchar(120) DEFAULT NULL,
  `recipient_email` varchar(190) DEFAULT NULL,
  `message` varchar(500) DEFAULT NULL,
  `send_on` date DEFAULT NULL,
  `delivery_status` enum('pending','sent','shipped','delivered') NOT NULL DEFAULT 'pending',
  `sent_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `pages`
--

CREATE TABLE `pages` (
  `id` int(10) UNSIGNED NOT NULL,
  `slug` varchar(80) NOT NULL,
  `title` varchar(190) NOT NULL,
  `meta_description` varchar(300) DEFAULT NULL,
  `body` mediumtext NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `pages`
--

INSERT INTO `pages` (`id`, `slug`, `title`, `meta_description`, `body`, `updated_at`) VALUES
(1, 'about-us', 'Our Story', 'Get to know Banca Services and our thoughtful approach to gifting and everyday guidance.', '<h2>Little gestures, big feelings</h2><p>Banca Services brings gifts and greetings together in one easy-to-explore place. From thoughtful birthday wishes to an everyday thank-you, we want finding the right gesture to feel simple and personal.</p><h2>What you can discover</h2><div class=\"info-cards\"><a href=\"/gift-cards\"><b>Gift cards</b><span>Discover digital and physical options. Each product has its own availability, value, delivery and redemption terms.</span></a><a href=\"/greeting-cards\"><b>Greeting cards</b><span>Browse celebrations, milestones and meaningful everyday messages. Personalisation is available on selected cards.</span></a><a href=\"/utility-services\"><b>Utility guides</b><span>Helpful information on common bill-payment and mobile-recharge journeys.</span></a></div><h2>Our approach</h2><p>Clear product descriptions, thoughtful presentation and a straightforward shopping experience. Where a card is supplied or issued by a third party, its specific validity and redemption conditions apply.</p><h2>Let\'s talk</h2><p>Need help finding something suitable, arranging a larger gifting order or asking about an existing order? <a href=\"/contact.html\">Get in touch with our team</a>.</p>', '2026-11-23 11:36:41'),
(2, 'utility-services', 'Utility Guides', 'Understand electricity, water, gas bills and mobile prepaid recharge before visiting an authorised payment channel.', '<p class=\"note\"><strong>Information only:</strong> Banca Services does not collect utility bill payments or process mobile recharges on this website. Always complete transactions through your biller, telecom operator, bank or another authorised channel.</p><p>Everyday payments can be easier when you know which details to keep ready and what to check before confirming a transaction. Use these quick guides to understand the usual steps.</p><div class=\"info-cards\"><a href=\"/bill-payment\"><b>Bill payment guide</b><span>Electricity, water, piped gas and LPG-related billing basics.</span></a><a href=\"/prepaid-recharge\"><b>Prepaid recharge guide</b><span>How to check your number, operator, plan and confirmation details.</span></a></div><h2>About Bharat Connect</h2><p>Bharat Connect (formerly the Bharat Bill Payment System, or BBPS) provides an interoperable network for many bill-payment categories in India. Availability varies by biller and payment channel. Read more on the <a href=\"https://www.bharat-connect.com/\" target=\"_blank\" rel=\"noopener noreferrer\">official Bharat Connect website</a>.</p><h2>Stay safe</h2><p>Check that you are on your biller\'s or payment provider\'s official service, verify your customer number and payable amount, and save the receipt or transaction reference. Never share OTPs, passwords or card PINs with anyone.</p>', '2026-11-23 11:36:41'),
(3, 'bill-payment', 'Bill Payment Guide', 'A practical introduction to checking and paying electricity, water and gas bills on authorised channels.', '<p class=\"note\"><strong>Please note:</strong> You cannot pay bills through Banca Services. This is an educational guide; use an authorised biller or payment partner to complete payment.</p><h2 id=\"electricity\">Electricity bills</h2><p>Keep your consumer/account number ready. On your electricity board\'s official portal or a supported bill-payment app, choose the board, enter your number and confirm the biller\'s name, amount and due date before making payment.</p><h2 id=\"water\">Water bills</h2><p>Water bills are commonly issued by the applicable municipality, corporation or utility. Locate the consumer ID on a recent bill, then use the provider\'s official payment channel and check the billing period.</p><h2 id=\"gas\">Gas bills</h2><p>For piped natural gas, you may need a customer or BP number. LPG bookings and payments have a different process depending on your distributor. Use your provider\'s published official channel and check its instructions.</p><h2>Other common categories</h2><p>Depending on the biller and channel, authorised systems such as Bharat Connect may also support DTH, broadband, insurance, FASTag and other bill types. Actual support changes over time; check the biller list on <a href=\"https://www.bharat-connect.com/or/billers/\" target=\"_blank\" rel=\"noopener noreferrer\">Bharat Connect</a>.</p><h2>Before you pay</h2><ol><li>Check the official service address or app name.</li><li>Choose the biller and enter the exact customer or account number.</li><li>Verify the displayed name, billing period and amount.</li><li>Complete payment using the options offered by that channel.</li><li>Save your receipt and reference number; contact your biller/provider for a dispute.</li></ol><h2>FAQs</h2><details><summary>Can I pay my electricity or water bill on Banca Services?</summary><p>No. This website explains the process but does not take bill payments.</p></details><details><summary>What if my payment is debited but the bill still shows unpaid?</summary><p>Keep the reference number and contact the payment provider or biller. Avoid paying twice until the earlier transaction is checked.</p></details><details><summary>Which billers are supported?</summary><p>Banca does not maintain a list of connected billers. Support depends on the bank, biller or authorised payment platform you choose.</p></details>', '2026-11-23 11:36:41'),
(4, 'prepaid-recharge', 'Prepaid Recharge Guide', 'Know what to check before recharging a prepaid mobile number through an authorised service.', '<p class=\"note\"><strong>Information only:</strong> Mobile recharges are not processed on Banca Services. Please use your telecom operator\'s official app, website or an authorised recharge platform.</p><h2>How prepaid recharge usually works</h2><ol><li>Open your operator\'s official app or a trusted authorised recharge platform.</li><li>Enter the 10-digit prepaid mobile number and verify the detected operator and circle.</li><li>Review available plans, validity, data allowances, call benefits and applicable terms.</li><li>Select a plan, double-check the mobile number and complete payment.</li><li>Keep your confirmation SMS or transaction reference.</li></ol><h2>Choosing the right plan</h2><p>Check plan validity and whether the included data, calling and SMS allowances match your needs. Plan details and pricing are determined by your operator and can change without notice.</p><h2>FAQs</h2><details><summary>Can I recharge a number directly here?</summary><p>No. Banca Services provides information and does not accept or process recharge payments.</p></details><details><summary>What if I recharge the wrong number?</summary><p>Contact the platform and operator immediately with the transaction reference. Reversal eligibility depends on the service provider\'s rules.</p></details><details><summary>Which operators and plans are available?</summary><p>See the current plans in the official operator app or the authorised platform you choose; Banca does not publish a live operator/plan directory.</p></details>', '2026-11-23 11:36:41'),
(5, 'privacy-policy', 'Privacy Policy', 'Draft policy outlining personal data categories, order processing and contact options.', '<p class=\"note\"><strong>Business review required:</strong> This is a general privacy-policy draft. Banca Services must approve the company identity, contact details, service providers, retention periods and applicable privacy requirements before publication.</p><h2>Information collected</h2><p>Depending on your use of the site, information may include contact details entered into enquiry forms, order and delivery details, transaction references, and technical information needed for security and website performance. Full card details are handled by the selected payment provider rather than collected through this storefront.</p><h2>Why information is used</h2><p>To answer enquiries, process orders, coordinate fulfilment, provide order updates, prevent misuse and meet applicable legal obligations.</p><h2>Service providers</h2><p>Relevant order and contact information may be shared with the payment provider, email provider, card supplier or shipping provider as required to fulfil an order. Their own privacy notices may apply.</p><h2>Your questions</h2><p>For access, correction or privacy concerns, <a href=\"/contact.html\">contact Banca Services</a>. The company should add the designated privacy contact before launch.</p>', '2026-11-23 11:36:41'),
(6, 'terms-and-conditions', 'Terms & Conditions', 'Draft terms for shopping on Banca Services, subject to business and legal approval.', '<p class=\"note\"><strong>Draft for approval:</strong> Complete business and legal review before enabling live sales. Card issuer, pricing, delivery, cancellation and dispute terms must be verified.</p><h2>Use of this website</h2><p>Site content and product descriptions are provided for browsing and shopping. You are responsible for supplying accurate contact and delivery details when placing an order.</p><h2>Products and availability</h2><p>Descriptions, prices, eligibility, delivery formats and availability may vary. Third-party gift cards remain subject to their issuer\'s redemption conditions. An order is not confirmed until the transaction and product availability are verified.</p><h2>Payments and orders</h2><p>Available payment methods are shown at checkout. Confirmation, delivery and applicable charges must be reviewed before completing payment.</p><h2>Contact</h2><p>For a transaction question or complaint, please use the <a href=\"/contact.html\">contact page</a>.</p>', '2026-11-23 11:36:41'),
(7, 'cookie-policy', 'Cookie Policy', 'Information about essential site storage and optional analytics.', '<p class=\"note\">Draft – confirm actual cookies, analytics tags, consent handling and retention settings before launch.</p><h2>Essential storage</h2><p>This website may use local browser storage for items such as the shopping cart and order preferences. Some functionality may not work without it.</p><h2>Analytics</h2><p>Optional analytics should be enabled only after the site owner has reviewed applicable privacy and consent requirements.</p><h2>Managing cookies</h2><p>You can manage cookies and stored site information through your browser settings.</p>', '2026-11-23 11:36:41'),
(8, 'disclaimer', 'Disclaimer', 'Important product and utility information for Banca Services customers.', '<h2>Utility information</h2><p>The utility guide pages are informational only. No bill payment or prepaid recharge is processed by Banca Services on this website. Banca does not claim to be a Bharat Connect operator or to be affiliated with any named utility or telecom provider.</p><h2>Gift cards</h2><p>Third-party vouchers, when offered, are subject to their issuing merchant\'s terms, eligibility, expiry and redemption rules. Always review the product description before purchasing.</p><h2>Content accuracy</h2><p>General guidance can change. Confirm current policies, prices and availability directly with the relevant provider.</p>', '2026-11-23 11:36:41'),
(9, 'shipping-delivery-policy', 'Shipping & Delivery Policy', 'Draft guidance on delivery methods for digital and physical gifts.', '<p class=\"note\"><strong>Launch review required:</strong> Add approved shipping locations, charges, dispatch times, couriers and escalation contacts before accepting physical orders.</p><h2>Digital delivery</h2><p>Eligible digital gift cards and greetings may be emailed to the recipient address supplied during checkout, subject to payment confirmation, supplier inventory and the selected send date.</p><h2>Physical delivery</h2><p>Printed greeting cards and other physical products require a correct delivery address. Charges and timing should be displayed during checkout and confirmed by the fulfilment partner.</p><h2>Delivery questions</h2><p>Use <a href=\"/track-order.html\">Track Order</a> or <a href=\"/contact.html\">contact us</a> for help with an existing order.</p>', '2026-11-23 11:36:41'),
(10, 'cancellation-policy', 'Cancellation Policy', 'Draft cancellation guidance for physical products and digital gift cards.', '<p class=\"note\"><strong>Approval needed:</strong> The final rules, exceptions and cancellation windows must be supplied by the business and checked against applicable law and payment-provider terms.</p><h2>Before fulfilment</h2><p>Contact support as soon as possible with your order number if you need to request a cancellation. Eligibility depends on the product type and fulfilment status.</p><h2>After delivery</h2><p>Third-party gift cards and customised goods may have different cancellation restrictions. Consult the terms shown on the product and final published policy.</p><p><a href=\"/contact.html\">Request assistance</a></p>', '2026-11-23 11:36:41'),
(11, 'return-refund-policy', 'Return & Refund Policy', 'Draft refund and return information for Banca Services.', '<p class=\"note\"><strong>Business/legal review required:</strong> Return windows, refund timing, exclusions, damaged-item handling and consumer rights must be finalised before live selling.</p><h2>Requesting help</h2><p>Send your order number and the reason for your request through the <a href=\"/contact.html\">contact form</a>. Keep product images and purchase confirmations where relevant.</p><h2>Digital vouchers</h2><p>Validity, redemption and refund restrictions depend on the issuer and the applicable product terms. Do not share or use a voucher code if you are raising a suspected delivery issue.</p><h2>Physical greetings</h2><p>The return and replacement process for printed or personalised cards will be displayed here once the business finalises its fulfilment rules.</p>', '2026-11-23 11:36:41'),
(12, 'payment-policy', 'Payment Policy', 'Draft payment information for supported checkout methods.', '<p class=\"note\">Draft for approval. Only payment options that have been configured and tested are made available at checkout.</p><h2>Payment processing</h2><p>Available online payment methods may be provided through Razorpay or SabPaisa, depending on merchant onboarding and configuration. Payment availability is displayed at checkout.</p><h2>Payment confirmations</h2><p>A payment receipt, transaction reference or provider message does not by itself guarantee that a third-party voucher has been delivered. Check the order confirmation and delivery status.</p><h2>Failed or duplicate payments</h2><p>If money has been debited but the order is not confirmed, save the transaction reference and contact support before attempting the same payment again.</p>', '2026-11-23 11:36:41'),
(13, 'gift-card-terms', 'Gift Card Terms', 'Important information about gift-card redemption and third-party issuer terms.', '<p class=\"note\">The purchase and redemption of a specific gift card is governed by the terms of its actual issuer. The examples shown on this website are not an offer to issue a stored-value instrument.</p><h2>Check each card before purchasing</h2><p>Review the issuer, denomination, supported redemption location or channel, validity date, exclusions, balance use, and any account requirements stated on the product page.</p><h2>Delivery and protection</h2><p>Digital voucher codes are sensitive. Keep them private and use them only on the issuer\'s authorised channels. Contact Banca Services if a code has not been delivered as expected.</p><h2>Regulatory information</h2><p>Some prepaid gift instruments may be subject to rules issued by the Reserve Bank of India; the issuer is responsible for its own compliance. Read the <a href=\"https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12156&Mode=0\" target=\"_blank\" rel=\"noopener noreferrer\">RBI\'s PPI directions</a> for further information.</p>', '2026-11-23 11:36:41'),
(14, 'greeting-card-purchase-policy', 'Greeting Card Purchase Policy', 'Draft purchase and personalisation information for greeting cards.', '<p class=\"note\">Final artwork, print, dispatch, cancellation and personalisation terms need business approval.</p><h2>Card designs and messages</h2><p>Descriptions explain whether an item is printed, digital or available in multiple formats. Personalisation is offered only when shown on the product page.</p><h2>Confirm your details</h2><p>Please review names, spelling, email addresses and custom messages carefully before ordering; a finalised personalised design may not be editable after processing starts.</p><h2>Support</h2><p>Contact support if you find an error or require assistance with an existing order.</p>', '2026-11-23 11:36:41'),
(15, 'grievance-redressal', 'Support & Grievance Redressal', 'How to contact Banca Services about orders, payments and customer service concerns.', '<p class=\"note\">The company must publish its official customer-care email, business address and designated grievance contact before launch.</p><h2>How to raise a concern</h2><p>Send your name, email, order number (if relevant), transaction reference and a summary of the concern through our <a href=\"/contact.html\">contact form</a>.</p><h2>What happens next</h2><p>The support team reviews the details and may request further information. Response and escalation timelines must be confirmed and published by the business.</p><h2>Payment disputes</h2><p>Keep the payment provider\'s transaction reference and avoid sharing card details, OTPs or other credentials in the contact form.</p>', '2026-11-23 11:36:41');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` int(10) UNSIGNED NOT NULL,
  `type` enum('giftcard','greeting') NOT NULL,
  `category_id` int(10) UNSIGNED DEFAULT NULL,
  `slug` varchar(160) NOT NULL,
  `sku` varchar(40) DEFAULT NULL,
  `name` varchar(190) NOT NULL,
  `description` text DEFAULT NULL,
  `price` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `mrp` int(10) UNSIGNED DEFAULT NULL,
  `stock` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `denominations` varchar(255) DEFAULT NULL COMMENT 'comma separated values, e.g. 500,1000,2000',
  `min_amount` int(10) UNSIGNED DEFAULT NULL,
  `max_amount` int(10) UNSIGNED DEFAULT NULL,
  `discount_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `delivery` enum('digital','physical','both') NOT NULL DEFAULT 'digital',
  `personalisable` tinyint(1) NOT NULL DEFAULT 0,
  `validity_text` varchar(190) DEFAULT NULL,
  `usage_instructions` text DEFAULT NULL,
  `supplier` varchar(190) DEFAULT NULL,
  `color` varchar(20) DEFAULT NULL,
  `ink` varchar(20) DEFAULT NULL,
  `art_text` varchar(80) DEFAULT NULL,
  `image` varchar(500) DEFAULT NULL,
  `tags` varchar(255) DEFAULT NULL COMMENT 'comma separated: bestseller,trending,new,featured,quick',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `type`, `category_id`, `slug`, `sku`, `name`, `description`, `price`, `mrp`, `stock`, `denominations`, `min_amount`, `max_amount`, `discount_percent`, `delivery`, `personalisable`, `validity_text`, `usage_instructions`, `supplier`, `color`, `ink`, `art_text`, `image`, `tags`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'giftcard', 1, 'banca-e-gift-card', NULL, 'Banca E-Gift Card', 'Our own gift card, sent by email in minutes. The recipient chooses what they love.', 500, NULL, 0, '500,1000,2000,5000', 100, 10000, 5.00, 'digital', 0, 'Valid for 12 months from the date of issue', 'Enter the code and PIN at checkout. Can be used in part; the balance stays on the card until it expires.', NULL, '#1E2A78', NULL, 'Banca', NULL, 'bestseller,quick,featured', 1, '2026-11-23 10:30:49', '2026-11-23 11:30:59'),
(2, 'giftcard', 1, 'shopping-e-gift-card', NULL, 'Shopping E-Gift Card', 'A shopping gift card delivered by email.', 500, NULL, 0, '500,1000,2000,5000', 100, 10000, 4.00, 'digital', 0, 'Valid for 12 months from the date of issue', 'Redeem online at checkout using the code and PIN.', NULL, '#121A52', NULL, 'Shopping', NULL, 'bestseller', 1, '2026-11-23 10:30:49', '2026-11-23 11:30:59'),
(3, 'giftcard', 1, 'dining-e-gift-card', NULL, 'Dining E-Gift Card', 'Treat them to a meal out.', 250, NULL, 0, '250,500,1000,2000', 250, 5000, 3.00, 'digital', 0, 'Valid for 6 months from the date of issue', 'Show the code at the restaurant when paying the bill.', NULL, '#C2410C', NULL, 'Dining', NULL, 'bestseller', 1, '2026-11-23 10:30:49', '2026-11-23 11:30:59'),
(4, 'giftcard', 1, 'entertainment-e-gift-card', NULL, 'Entertainment E-Gift Card', 'Movies, shows and more.', 250, NULL, 0, '250,500,1000', 250, 2000, 0.00, 'digital', 0, 'Valid for 6 months from the date of issue', 'Apply the code when booking online.', NULL, '#0E7490', NULL, 'Entertainment', NULL, 'bestseller', 1, '2026-11-23 10:30:49', '2026-11-23 11:30:59'),
(5, 'giftcard', 2, 'festive-gift-card', NULL, 'Festive Gift Card', 'A printed gift card in a festive envelope, shipped to your door.', 1000, NULL, 0, '1000,2000,5000', 1000, 10000, 0.00, 'physical', 0, 'Valid for 12 months from the date of issue', 'Scratch the panel on the back to reveal the PIN.', NULL, '#F5A524', NULL, 'Festive', NULL, 'new', 1, '2026-11-23 10:30:49', '2026-11-23 11:30:59'),
(6, 'greeting', 3, 'classic-birthday-card', NULL, 'Classic Birthday Card', 'A cheerful birthday card. Add their name and your message.', 49, 99, 120, NULL, NULL, NULL, 0.00, 'both', 1, NULL, NULL, NULL, '#FEF3DC', '#121A52', 'Happy\nBirthday', NULL, 'trending', 1, '2026-11-23 10:30:49', '2026-11-23 10:30:49'),
(7, 'greeting', 6, 'festival-of-lights-card', NULL, 'Festival of Lights Card', 'Warm wishes for the festival of lights.', 79, 79, 80, NULL, NULL, NULL, 0.00, 'both', 1, NULL, NULL, NULL, '#1E2A78', '#FDE7BC', 'Shubh\nDeepavali', NULL, 'trending', 1, '2026-11-23 10:30:49', '2026-11-23 10:30:49'),
(8, 'greeting', 4, 'anniversary-card', NULL, 'Anniversary Card', 'Celebrate another year together.', 69, 99, 60, NULL, NULL, NULL, 0.00, 'both', 1, NULL, NULL, NULL, '#FCE7E4', '#9F1239', 'Together\nForever', NULL, 'trending', 1, '2026-11-23 10:30:49', '2026-11-23 10:30:49'),
(9, 'greeting', 5, 'wedding-wishes-card', NULL, 'Wedding Wishes Card', 'For the happy couple.', 99, 99, 50, NULL, NULL, NULL, 0.00, 'physical', 1, NULL, NULL, NULL, '#EEF0FA', '#1E2A78', 'Just\nMarried', NULL, 'trending', 1, '2026-11-23 10:30:49', '2026-11-23 10:30:49'),
(10, 'greeting', 8, 'thank-you-card', NULL, 'Thank You Card', 'A simple way to say thanks.', 49, 49, 150, NULL, NULL, NULL, 0.00, 'both', 0, NULL, NULL, NULL, '#F5A524', '#121A52', 'Thank\nYou', NULL, 'trending', 1, '2026-11-23 10:30:49', '2026-11-23 10:30:49'),
(11, 'greeting', 7, 'congratulations-card', NULL, 'Congratulations Card', 'For big wins and small ones.', 59, 79, 90, NULL, NULL, NULL, 0.00, 'both', 1, NULL, NULL, NULL, '#121A52', '#FFFFFF', 'Well\nDone!', NULL, 'trending', 1, '2026-11-23 10:30:49', '2026-11-23 10:30:49');

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE `settings` (
  `id` tinyint(3) UNSIGNED NOT NULL DEFAULT 1,
  `store_name` varchar(120) NOT NULL DEFAULT 'Banca Services',
  `announcement` varchar(255) DEFAULT NULL,
  `hero_title` varchar(190) DEFAULT NULL,
  `hero_subtitle` varchar(400) DEFAULT NULL,
  `phone` varchar(40) DEFAULT NULL,
  `email` varchar(190) DEFAULT NULL,
  `address` varchar(400) DEFAULT NULL,
  `support_hours` varchar(120) DEFAULT NULL,
  `map_embed_url` varchar(1000) DEFAULT NULL,
  `facebook_url` varchar(300) DEFAULT NULL,
  `instagram_url` varchar(300) DEFAULT NULL,
  `x_url` varchar(300) DEFAULT NULL,
  `youtube_url` varchar(300) DEFAULT NULL,
  `ga4_id` varchar(40) DEFAULT NULL,
  `currency` char(3) NOT NULL DEFAULT 'INR',
  `free_shipping_above` int(10) UNSIGNED NOT NULL DEFAULT 499,
  `shipping_fee` int(10) UNSIGNED NOT NULL DEFAULT 49,
  `tax_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `cod_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `razorpay_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `razorpay_key_id` varchar(64) DEFAULT NULL,
  `razorpay_key_secret` varchar(128) DEFAULT NULL,
  `sabpaisa_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `settings`
--

INSERT INTO `settings` (`id`, `store_name`, `announcement`, `hero_title`, `hero_subtitle`, `phone`, `email`, `address`, `support_hours`, `map_embed_url`, `facebook_url`, `instagram_url`, `x_url`, `youtube_url`, `ga4_id`, `currency`, `free_shipping_above`, `shipping_fee`, `tax_percent`, `cod_enabled`, `razorpay_enabled`, `razorpay_key_id`, `razorpay_key_secret`, `sabpaisa_enabled`, `updated_at`) VALUES
(1, 'Banca Services', 'Thoughtful gifts · Beautiful greetings · Everyday utility guides', '', '', '', '', '', 'Mon–Sat, 10am–7pm', NULL, NULL, NULL, NULL, NULL, NULL, 'INR', 499, 49, 0.00, 0, 0, NULL, NULL, 0, '2026-11-23 11:36:41');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_admin_email` (`email`);

--
-- Indexes for table `banca_backup_banners_pre_redesign`
--
ALTER TABLE `banca_backup_banners_pre_redesign`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `banca_backup_pages_pre_redesign`
--
ALTER TABLE `banca_backup_pages_pre_redesign`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_page_slug` (`slug`);

--
-- Indexes for table `banca_backup_settings_pre_redesign`
--
ALTER TABLE `banca_backup_settings_pre_redesign`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `banners`
--
ALTER TABLE `banners`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_cat_slug` (`slug`);

--
-- Indexes for table `coupons`
--
ALTER TABLE `coupons`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_coupon` (`code`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_banca_customers_email` (`email`);

--
-- Indexes for table `customer_addresses`
--
ALTER TABLE `customer_addresses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `customer_id_idx` (`customer_id`);

--
-- Indexes for table `customer_password_resets`
--
ALTER TABLE `customer_password_resets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_banca_reset_token` (`token_hash`),
  ADD KEY `idx_reset_customer` (`customer_id`);

--
-- Indexes for table `gift_codes`
--
ALTER TABLE `gift_codes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_code` (`product_id`,`code`),
  ADD KEY `idx_code_pick` (`product_id`,`status`,`amount`),
  ADD KEY `idx_code_item` (`order_item_id`);

--
-- Indexes for table `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_msg_date` (`created_at`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_order_no` (`order_no`),
  ADD KEY `idx_order_date` (`created_at`),
  ADD KEY `idx_order_email` (`email`),
  ADD KEY `idx_order_rzp` (`razorpay_order_id`),
  ADD KEY `idx_order_sp` (`sabpaisa_txn_id`),
  ADD KEY `idx_banca_orders_customer` (`customer_id`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_item_order` (`order_id`),
  ADD KEY `idx_item_product` (`product_id`);

--
-- Indexes for table `pages`
--
ALTER TABLE `pages`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_page_slug` (`slug`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_prod_slug` (`slug`),
  ADD KEY `idx_prod_type` (`type`,`is_active`),
  ADD KEY `idx_prod_cat` (`category_id`);

--
-- Indexes for table `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `banca_backup_banners_pre_redesign`
--
ALTER TABLE `banca_backup_banners_pre_redesign`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `banca_backup_pages_pre_redesign`
--
ALTER TABLE `banca_backup_pages_pre_redesign`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `banners`
--
ALTER TABLE `banners`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `coupons`
--
ALTER TABLE `coupons`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `customer_addresses`
--
ALTER TABLE `customer_addresses`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `customer_password_resets`
--
ALTER TABLE `customer_password_resets`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `gift_codes`
--
ALTER TABLE `gift_codes`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- AUTO_INCREMENT for table `messages`
--
ALTER TABLE `messages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `pages`
--
ALTER TABLE `pages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `customer_addresses`
--
ALTER TABLE `customer_addresses`
  ADD CONSTRAINT `fk_banca_customer_address` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `customer_password_resets`
--
ALTER TABLE `customer_password_resets`
  ADD CONSTRAINT `fk_banca_reset_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `gift_codes`
--
ALTER TABLE `gift_codes`
  ADD CONSTRAINT `fk_code_item` FOREIGN KEY (`order_item_id`) REFERENCES `order_items` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_code_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_banca_order_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `fk_item_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_item_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `fk_prod_cat` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
