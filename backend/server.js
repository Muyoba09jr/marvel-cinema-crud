const express = require('express');
const cors = require('cors');
require('dotenv').config();
const mysql = require('mysql2');

const app = express();
const PORT = process.env.PORT || 3000;

// Create MySQL connection
const connection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

// Middleware
app.use(cors());
app.use(express.json());

// ========== EXISTING SHOWTIME ROUTES ==========

// GET /api/showtimes - List all records
app.get('/api/showtimes', (req, res) => {
    const sql = 'SELECT * FROM showtimes ORDER BY show_time';
    connection.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching showtimes:', err);
            return res.status(500).json({ error: 'Failed to fetch showtimes' });
        }
        res.json(results);
    });
});

// GET /api/showtimes/:id - Get one record
app.get('/api/showtimes/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'SELECT * FROM showtimes WHERE id = ?';
    
    connection.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Error fetching showtime:', err);
            return res.status(500).json({ error: 'Failed to fetch showtime' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Showtime not found' });
        }
        res.json(results[0]);
    });
});

// POST /api/showtimes - Create a record
app.post('/api/showtimes', (req, res) => {
    const { movie_title, show_time, hall_number, duration_minutes, price, available_seats } = req.body;
    
    if (!movie_title || !show_time || !hall_number || !duration_minutes || !price || !available_seats) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const sql = 'INSERT INTO showtimes (movie_title, show_time, hall_number, duration_minutes, price, available_seats) VALUES (?, ?, ?, ?, ?, ?)';
    
    connection.query(sql, [movie_title, show_time, hall_number, duration_minutes, price, available_seats], (err, results) => {
        if (err) {
            console.error('Error creating showtime:', err);
            return res.status(500).json({ error: 'Failed to create showtime' });
        }
        res.status(201).json({ 
            id: results.insertId,
            message: 'Showtime created successfully'
        });
    });
});

// PUT /api/showtimes/:id - Update a record
app.put('/api/showtimes/:id', (req, res) => {
    const { id } = req.params;
    const { movie_title, show_time, hall_number, duration_minutes, price, available_seats } = req.body;
    
    const sql = 'UPDATE showtimes SET movie_title = ?, show_time = ?, hall_number = ?, duration_minutes = ?, price = ?, available_seats = ? WHERE id = ?';
    
    connection.query(sql, [movie_title, show_time, hall_number, duration_minutes, price, available_seats, id], (err, results) => {
        if (err) {
            console.error('Error updating showtime:', err);
            return res.status(500).json({ error: 'Failed to update showtime' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Showtime not found' });
        }
        res.json({ message: 'Showtime updated successfully' });
    });
});

// DELETE /api/showtimes/:id - Delete a record
app.delete('/api/showtimes/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'DELETE FROM showtimes WHERE id = ?';
    
    connection.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Error deleting showtime:', err);
            return res.status(500).json({ error: 'Failed to delete showtime' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Showtime not found' });
        }
        res.json({ message: 'Showtime deleted successfully' });
    });
});

// ========== NEW TICKET ROUTES ==========

// GET all tickets with showtime details
app.get('/api/tickets', (req, res) => {
    const sql = `
        SELECT t.*, s.movie_title, s.show_time, s.hall_number 
        FROM tickets t 
        JOIN showtimes s ON t.showtime_id = s.id 
        ORDER BY t.booking_date DESC
    `;
    connection.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching tickets:', err);
            return res.status(500).json({ error: 'Failed to fetch tickets' });
        }
        res.json(results);
    });
});

// GET tickets for specific showtime
app.get('/api/tickets/showtime/:showtimeId', (req, res) => {
    const { showtimeId } = req.params;
    const sql = `
        SELECT t.*, s.movie_title, s.show_time 
        FROM tickets t 
        JOIN showtimes s ON t.showtime_id = s.id 
        WHERE t.showtime_id = ?
        ORDER BY t.booking_date DESC
    `;
    
    connection.query(sql, [showtimeId], (err, results) => {
        if (err) {
            console.error('Error fetching tickets:', err);
            return res.status(500).json({ error: 'Failed to fetch tickets' });
        }
        res.json(results);
    });
});

// POST create new ticket with validation (MAX 5 TICKETS)
app.post('/api/tickets', (req, res) => {
    const { showtime_id, customer_name, customer_email, customer_phone, seats_booked } = req.body;
    
    // Validation
    if (!showtime_id || !customer_name || !customer_email || !seats_booked) {
        return res.status(400).json({ error: 'Required fields missing' });
    }
    
    if (seats_booked < 1 || seats_booked > 5) {
        return res.status(400).json({ error: 'Can only book 1-5 tickets per person' });
    }

    // Check available seats
    const checkSeatsSql = 'SELECT available_seats, price FROM showtimes WHERE id = ?';
    connection.query(checkSeatsSql, [showtime_id], (checkErr, checkResults) => {
        if (checkErr) {
            console.error('Error checking seats:', checkErr);
            return res.status(500).json({ error: 'Failed to check seat availability' });
        }
        
        if (checkResults.length === 0) {
            return res.status(404).json({ error: 'Showtime not found' });
        }
        
        const availableSeats = checkResults[0].available_seats;
        const pricePerTicket = checkResults[0].price;
        
        if (seats_booked > availableSeats) {
            return res.status(400).json({ error: `Only ${availableSeats} seats available` });
        }
        
        const total_amount = seats_booked * pricePerTicket;
        const booking_reference = 'TKT' + Date.now();
        
        // Create ticket
        const insertSql = `
            INSERT INTO tickets 
            (showtime_id, customer_name, customer_email, customer_phone, seats_booked, total_amount, booking_reference) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        connection.query(insertSql, [
            showtime_id, customer_name, customer_email, customer_phone, 
            seats_booked, total_amount, booking_reference
        ], (insertErr, insertResults) => {
            if (insertErr) {
                console.error('Error creating ticket:', insertErr);
                return res.status(500).json({ error: 'Failed to create ticket' });
            }
            
            // Update available seats
            const updateSql = 'UPDATE showtimes SET available_seats = available_seats - ? WHERE id = ?';
            connection.query(updateSql, [seats_booked, showtime_id], (updateErr) => {
                if (updateErr) {
                    console.error('Error updating seats:', updateErr);
                }
            });
            
            res.status(201).json({ 
                id: insertResults.insertId,
                booking_reference: booking_reference,
                total_amount: total_amount,
                message: 'Ticket booked successfully'
            });
        });
    });
});

// GET ticket sales summary
app.get('/api/tickets/summary', (req, res) => {
    const sql = `
        SELECT 
            COUNT(*) as total_tickets,
            SUM(seats_booked) as total_seats_sold,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as average_sale
        FROM tickets
    `;
    connection.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching ticket summary:', err);
            return res.status(500).json({ error: 'Failed to fetch ticket summary' });
        }
        res.json(results[0]);
    });
});

// Start server
app.listen(PORT, () => {
    console.log('Cinema Showtimes CRUD API running on port ' + PORT);
    console.log('API Endpoints:');
    console.log('   GET    http://localhost:' + PORT + '/api/showtimes');
    console.log('   GET    http://localhost:' + PORT + '/api/showtimes/:id');
    console.log('   POST   http://localhost:' + PORT + '/api/showtimes');
    console.log('   PUT    http://localhost:' + PORT + '/api/showtimes/:id');
    console.log('   DELETE http://localhost:' + PORT + '/api/showtimes/:id');
    console.log('   GET    http://localhost:' + PORT + '/api/tickets');
    console.log('   GET    http://localhost:' + PORT + '/api/tickets/summary');
    console.log('   POST   http://localhost:' + PORT + '/api/tickets');
});