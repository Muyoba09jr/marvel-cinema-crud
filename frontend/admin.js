// Cinema Admin Panel - Complete Management System
class CinemaAdmin {
    constructor() {
        this.baseURL = 'http://localhost:3000/api';
        this.showtimes = [];
        this.tickets = [];
        this.ticketSummary = {};
        this.init();
    }

    async init() {
        await this.loadShowtimes();
        await this.loadTickets();
        await this.loadTicketSummary();
        this.setupEventListeners();
        this.renderDashboard();
        this.renderShowtimesList();
        this.renderTicketsList();
        this.populateShowtimeDropdown();
    }

    // Load data from API
    async loadShowtimes() {
        try {
            const response = await fetch(`${this.baseURL}/showtimes`);
            this.showtimes = await response.json();
        } catch (error) {
            this.showError('showtimesList', 'Error loading showtimes. Make sure backend server is running.');
        }
    }

    async loadTickets() {
        try {
            const response = await fetch(`${this.baseURL}/tickets`);
            this.tickets = await response.json();
        } catch (error) {
            this.showError('ticketsList', 'Error loading tickets.');
        }
    }

    async loadTicketSummary() {
        try {
            const response = await fetch(`${this.baseURL}/tickets/summary`);
            this.ticketSummary = await response.json();
        } catch (error) {
            console.error('Error loading ticket summary:', error);
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Add showtime form
        document.getElementById('addShowtimeForm').addEventListener('submit', (e) => this.handleAddShowtime(e));
        
        // Sell tickets form
        document.getElementById('sellTicketsForm').addEventListener('submit', (e) => this.handleSellTickets(e));
        
        // Showtime selection for tickets
        document.getElementById('ticketShowtime').addEventListener('change', (e) => this.updateTicketPrice(e));
    }

    // Render dashboard statistics
    renderDashboard() {
        document.getElementById('totalShowtimes').textContent = this.showtimes.length;
        document.getElementById('totalTickets').textContent = this.ticketSummary.total_tickets || 0;
        document.getElementById('totalRevenue').textContent = 'K ' + (this.ticketSummary.total_revenue || 0);
        
        const totalSeats = this.showtimes.reduce((sum, showtime) => sum + showtime.available_seats, 0);
        document.getElementById('availableSeats').textContent = totalSeats;
    }

    // Render showtimes list
    renderShowtimesList() {
        const container = document.getElementById('showtimesList');
        
        if (!this.showtimes || this.showtimes.length === 0) {
            container.innerHTML = '<div class="error">No showtimes found</div>';
            return;
        }

        let html = `
            <table>
                <thead>
                    <tr>
                        <th>Movie</th>
                        <th>Time</th>
                        <th>Hall</th>
                        <th>Duration</th>
                        <th>Price</th>
                        <th>Seats</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        this.showtimes.forEach(showtime => {
            const seatsStatus = this.getSeatsStatus(showtime.available_seats);
            html += `
                <tr>
                    <td><strong>${showtime.movie_title}</strong></td>
                    <td>${showtime.show_time}</td>
                    <td>Hall ${showtime.hall_number}</td>
                    <td>${showtime.duration_minutes}min</td>
                    <td>K ${showtime.price}</td>
                    <td class="${seatsStatus.class}">${showtime.available_seats} seats</td>
                    <td><span class="status-badge ${seatsStatus.badge}">${seatsStatus.text}</span></td>
                    <td>
                        <button class="btn btn-secondary" onclick="cinemaAdmin.editShowtime(${showtime.id})" style="margin-right: 5px;">Edit</button>
                        <button class="btn btn-danger" onclick="cinemaAdmin.deleteShowtime(${showtime.id})">Delete</button>
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
    }

    // Render tickets list
    renderTicketsList() {
        const container = document.getElementById('ticketsList');
        
        if (!this.tickets || this.tickets.length === 0) {
            container.innerHTML = '<div class="error">No tickets sold yet</div>';
            return;
        }

        let html = '<h3 style="color: #ffcc00; margin-bottom: 15px;">Recent Ticket Sales</h3>';
        
        this.tickets.forEach(ticket => {
            html += `
                <div class="ticket-item">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div>
                            <strong>${ticket.customer_name}</strong> - ${ticket.customer_email}
                            <div style="margin-top: 5px;">
                                <small>Movie: ${ticket.movie_title} | ${ticket.show_time} (Hall ${ticket.hall_number})</small>
                            </div>
                            <div>
                                <small>Tickets: ${ticket.seats_booked} | Total: K${ticket.total_amount} | Ref: ${ticket.booking_reference}</small>
                            </div>
                            <div>
                                <small>Booked: ${new Date(ticket.booking_date).toLocaleString()}</small>
                            </div>
                        </div>
                        <div>
                            <span class="status-badge status-available">Confirmed</span>
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    // Populate showtime dropdown for ticket sales
    populateShowtimeDropdown() {
        const dropdown = document.getElementById('ticketShowtime');
        dropdown.innerHTML = '<option value="">Select Showtime</option>';
        
        this.showtimes.forEach(showtime => {
            if (showtime.available_seats > 0) {
                const option = document.createElement('option');
                option.value = showtime.id;
                option.textContent = `${showtime.movie_title} - ${showtime.show_time} (Hall ${showtime.hall_number}) - ${showtime.available_seats} seats - K${showtime.price}`;
                option.setAttribute('data-price', showtime.price);
                dropdown.appendChild(option);
            }
        });
    }

    // Update ticket price when showtime is selected
    updateTicketPrice(event) {
        const selectedOption = event.target.options[event.target.selectedIndex];
        const price = selectedOption.getAttribute('data-price');
        const quantity = document.getElementById('ticketQuantity').value;
        
        if (price) {
            const total = price * quantity;
            document.getElementById('ticketPriceInfo').innerHTML = `
                <strong>Price Calculation:</strong><br>
                ${quantity} tickets × K${price} = <strong>K${total}</strong>
            `;
        }
    }

    // Handle add showtime form
    async handleAddShowtime(e) {
        e.preventDefault();
        
        const formData = {
            movie_title: document.getElementById('movieTitle').value,
            show_time: document.getElementById('showTime').value + ':00',
            hall_number: parseInt(document.getElementById('hallNumber').value),
            duration_minutes: parseInt(document.getElementById('duration').value),
            price: parseFloat(document.getElementById('price').value),
            available_seats: parseInt(document.getElementById('seats').value)
        };

        try {
            const response = await fetch(`${this.baseURL}/showtimes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (response.ok) {
                this.showSuccess('Showtime added successfully!');
                document.getElementById('addShowtimeForm').reset();
                await this.loadShowtimes();
                this.renderDashboard();
                this.renderShowtimesList();
                this.populateShowtimeDropdown();
            } else {
                this.showError('showtimesList', result.error || 'Error adding showtime');
            }
        } catch (error) {
            this.showError('showtimesList', 'Error adding showtime. Make sure backend server is running.');
        }
    }

    // Handle sell tickets form
    async handleSellTickets(e) {
        e.preventDefault();
        
        const showtimeId = document.getElementById('ticketShowtime').value;
        const formData = {
            showtime_id: parseInt(showtimeId),
            customer_name: document.getElementById('customerName').value,
            customer_email: document.getElementById('customerEmail').value,
            customer_phone: document.getElementById('customerPhone').value,
            seats_booked: parseInt(document.getElementById('ticketQuantity').value)
        };

        try {
            const response = await fetch(`${this.baseURL}/tickets`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (response.ok) {
                this.showSuccess(`Tickets sold successfully! Booking Reference: ${result.booking_reference}`);
                document.getElementById('sellTicketsForm').reset();
                document.getElementById('ticketPriceInfo').innerHTML = 'Select a showtime to see price';
                
                await this.loadShowtimes();
                await this.loadTickets();
                await this.loadTicketSummary();
                
                this.renderDashboard();
                this.renderShowtimesList();
                this.renderTicketsList();
                this.populateShowtimeDropdown();
            } else {
                this.showError('ticketsList', result.error || 'Error selling tickets');
            }
        } catch (error) {
            this.showError('ticketsList', 'Error selling tickets. Make sure backend server is running.');
        }
    }

    // Edit showtime
    async editShowtime(id) {
        const showtime = this.showtimes.find(s => s.id === id);
        
        const newMovieTitle = prompt('Enter new movie title:', showtime.movie_title);
        const newShowTime = prompt('Enter new show time (HH:MM):', showtime.show_time.slice(0, 5));
        const newHall = prompt('Enter new hall number:', showtime.hall_number);
        const newDuration = prompt('Enter new duration (minutes):', showtime.duration_minutes);
        const newPrice = prompt('Enter new price:', showtime.price);
        const newSeats = prompt('Enter available seats:', showtime.available_seats);

        if (newMovieTitle && newShowTime && newHall && newDuration && newPrice && newSeats) {
            const updatedData = {
                movie_title: newMovieTitle,
                show_time: newShowTime + ':00',
                hall_number: parseInt(newHall),
                duration_minutes: parseInt(newDuration),
                price: parseFloat(newPrice),
                available_seats: parseInt(newSeats)
            };

            try {
                const response = await fetch(`${this.baseURL}/showtimes/${id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(updatedData)
                });

                if (response.ok) {
                    this.showSuccess('Showtime updated successfully!');
                    await this.loadShowtimes();
                    this.renderDashboard();
                    this.renderShowtimesList();
                    this.populateShowtimeDropdown();
                } else {
                    this.showError('showtimesList', 'Error updating showtime');
                }
            } catch (error) {
                this.showError('showtimesList', 'Error updating showtime');
            }
        }
    }

    // Delete showtime
    async deleteShowtime(id) {
        if (!confirm('Are you sure you want to delete this showtime?')) return;

        try {
            const response = await fetch(`${this.baseURL}/showtimes/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showSuccess('Showtime deleted successfully!');
                await this.loadShowtimes();
                this.renderDashboard();
                this.renderShowtimesList();
                this.populateShowtimeDropdown();
            } else {
                this.showError('showtimesList', 'Error deleting showtime');
            }
        } catch (error) {
            this.showError('showtimesList', 'Error deleting showtime');
        }
    }

    // Helper functions
    getSeatsStatus(seats) {
        if (seats > 20) return { class: 'seats-available', badge: 'status-available', text: 'Available' };
        if (seats > 0) return { class: 'seats-low', badge: 'status-warning', text: 'Low' };
        return { class: 'seats-sold-out', badge: 'status-sold-out', text: 'Sold Out' };
    }

    showSuccess(message) {
        alert('SUCCESS: ' + message);
    }

    showError(containerId, message) {
        const container = document.getElementById(containerId);
        container.innerHTML = `<div class="error">${message}</div>`;
    }
}

// Initialize the admin panel when page loads
const cinemaAdmin = new CinemaAdmin();