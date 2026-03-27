-- Database initialization script for PostgreSQL
-- Run this in your psql terminal:
-- CREATE DATABASE saitraders_db;

DROP TABLE IF EXISTS products;

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DOUBLE PRECISION NOT NULL,
    stock DOUBLE PRECISION NOT NULL,
    image_url VARCHAR(1000)
);

CREATE TABLE admin (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(100) NOT NULL
);

INSERT INTO admin (username, password) VALUES ('admin', 'admin');

DROP TABLE IF EXISTS orders;

CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    address TEXT NOT NULL,
    product_details TEXT NOT NULL,
    total_quantity DOUBLE PRECISION NOT NULL,
    total_price DOUBLE PRECISION NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending',
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Preload initial products
INSERT INTO products (name, price, stock, image_url) VALUES 
('Cashew', 840, 100, 'https://images.unsplash.com/photo-1553181239-260389a05842?w=500&q=80'),
('Almond', 880, 150, 'https://images.unsplash.com/photo-1508061461508-cb18c242f556?w=500&q=80'),
('Kishmish', 480, 200, 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80'),
('Raisins', 500, 200, 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80'),
('Anjeer', 1120, 50, 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80'),
('Walnut', 1280, 80, 'https://images.unsplash.com/photo-1553181239-260389a05842?w=500&q=80'),
('Salted Pistachios', 1200, 100, 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80'),
('Green Pistachios', 2200, 60, 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80'),
('Makhana', 980, 120, 'https://images.unsplash.com/photo-1553181239-260389a05842?w=500&q=80'),
('Dry Date (Black)', 240, 250, 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80');
