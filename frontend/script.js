// Cinema Website JavaScript

document.addEventListener('DOMContentLoaded', function() {
    console.log('Zambia Cinema website loaded successfully!');
    
    // Initialize all components
    initSeatSelection();
    initFilters();
    initBookingSystem();
    initModal();
    initNavigation();
    
    // Auto-hide splash screen
    setTimeout(() => {
        const splash = document.getElementById('splash');
        if (splash) {
            splash.style.display = 'none';
        }
    }, 3000);
});

// Seat Selection System
function initSeatSelection() {
    const seatsContainer = document.getElementById('seatsContainer');
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const seatsPerRow = 10;
    
    // Clear existing seats
    seatsContainer.innerHTML = '';
    
    // Generate seats
    rows.forEach(row => {
        for (let i = 1; i <= seatsPerRow; i++) {
            const seat = document.createElement('div');
            seat.className = 'seat available';
            seat.textContent = row + i;
            seat.setAttribute('data-seat', row + i);
            
            // Randomly mark some seats as occupied (30% chance)
            if (Math.random() < 0.3) {
                seat.classList.remove('available');
                seat.classList.add('occupied');
            }
            
            // Add click event for seat selection
            seat.addEventListener('click', function() {
                if (this.classList.contains('occupied')) {
                    showNotification('This seat is already occupied!', 'error');
                    return;
                }
                
                const ticketCount = parseInt(document.getElementById('ticketCount').value) || 1;
                const selectedSeats = document.querySelectorAll('.seat.selected');
                
                if (this.classList.contains('selected')) {
                    this.classList.remove('selected');
                    this.classList.add('available');
                } else {
                    if (selectedSeats.length >= ticketCount) {
                        showNotification(`You can only select ${ticketCount} seat(s)`, 'warning');
                        return;
                    }
                    this.classList.remove('available');
                    this.classList.add('selected');
                }
                
                updateBookingSummary();
            });
            
            seatsContainer.appendChild(seat);
        }
    });
    
    console.log('Seat selection system initialized');
}

// Filter System
function initFilters() {
    const applyFiltersBtn = document.getElementById('applyFilters');
    const timeFilter = document.getElementById('timeFilter');
    const hallFilter = document.getElementById('hallFilter');
    const showtimesTable = document.getElementById('showtimesTable');
    
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', function() {
            const timeValue = timeFilter.value;
            const hallValue = hallFilter.value;
            
            const rows = showtimesTable.querySelectorAll('tbody tr');
            
            rows.forEach(row => {
                const rowTime = row.getAttribute('data-time');
                const rowHall = row.getAttribute('data-hall');
                
                let showRow = true;
                
                // Time filter
                if (timeValue !== 'all' && rowTime !== timeValue) {
                    showRow = false;
                }
                
                // Hall filter
                if (hallValue !== 'all' && !rowHall.includes(hallValue)) {
                    showRow = false;
                }
                
                row.style.display = showRow ? '' : 'none';
            });
            
            showNotification('Filters applied successfully!', 'success');
        });
    }
    
    // Quick booking buttons
    const bookNowButtons = document.querySelectorAll('.book-now');
    bookNowButtons.forEach(button => {
        button.addEventListener('click', function() {
            const movie = this.getAttribute('data-movie');
            document.getElementById('movieSelect').value = movie;
            
            // Scroll to booking section
            document.getElementById('booking').scrollIntoView({ 
                behavior: 'smooth' 
            });
            
            showNotification(`Selected: ${movie}`, 'success');
        });
    });
    
    console.log('Filter system initialized');
}

// Booking System
function initBookingSystem() {
    const movieSelect = document.getElementById('movieSelect');
    const ticketCount = document.getElementById('ticketCount');
    const proceedToPayment = document.getElementById('proceedToPayment');
    const featuredBookBtn = document.getElementById('featuredBookBtn');
    
    // Update summary when movie or ticket count changes
    if (movieSelect) {
        movieSelect.addEventListener('change', updateBookingSummary);
    }
    
    if (ticketCount) {
        ticketCount.addEventListener('change', function() {
            updateBookingSummary();
            // Clear selected seats when ticket count changes
            const selectedSeats = document.querySelectorAll('.seat.selected');
            selectedSeats.forEach(seat => {
                seat.classList.remove('selected');
                seat.classList.add('available');
            });
        });
    }
    
    // Proceed to payment
    if (proceedToPayment) {
        proceedToPayment.addEventListener('click', function() {
            const selectedSeats = document.querySelectorAll('.seat.selected');
            const ticketCount = parseInt(document.getElementById('ticketCount').value) || 1;
            
            if (selectedSeats.length === 0) {
                showNotification('Please select at least one seat!', 'error');
                return;
            }
            
            if (selectedSeats.length !== ticketCount) {
                showNotification(`Please select exactly ${ticketCount} seat(s)`, 'warning');
                return;
            }
            
            const movie = document.getElementById('movieSelect').value;
            if (!movie) {
                showNotification('Please select a movie!', 'error');
                return;
            }
            
            // Simulate payment process
            simulatePayment();
        });
    }
    
    // Featured movie book button
    if (featuredBookBtn) {
        featuredBookBtn.addEventListener('click', function() {
            document.getElementById('movieSelect').value = 'Avengers: Endgame';
            document.getElementById('booking').scrollIntoView({ 
                behavior: 'smooth' 
            });
            updateBookingSummary();
            showNotification('Avengers: Endgame selected!', 'success');
        });
    }
    
    console.log('Booking system initialized');
}

// Update Booking Summary
function updateBookingSummary() {
    const movieSelect = document.getElementById('movieSelect');
    const ticketCount = parseInt(document.getElementById('ticketCount').value) || 1;
    const selectedSeats = document.querySelectorAll('.seat.selected');
    
    const summaryTicketCount = document.getElementById('summaryTicketCount');
    const summaryTicketPrice = document.getElementById('summaryTicketPrice');
    const totalPrice = document.getElementById('totalPrice');
    
    if (summaryTicketCount) {
        summaryTicketCount.textContent = selectedSeats.length;
    }
    
    // Calculate price based on movie
    let pricePerTicket = 0;
    const movie = movieSelect.value;
    
    if (movie.includes('Avengers')) pricePerTicket = 85;
    else if (movie.includes('Spider Man')) pricePerTicket = 80;
    else if (movie.includes('Doctor Strange')) pricePerTicket = 75;
    else if (movie.includes('Captain America')) pricePerTicket = 80;
    else if (movie.includes('Black Panther')) pricePerTicket = 85;
    
    const ticketTotal = selectedSeats.length * pricePerTicket;
    const serviceFee = 10;
    const total = ticketTotal + serviceFee;
    
    if (summaryTicketPrice) {
        summaryTicketPrice.textContent = ticketTotal;
    }
    
    if (totalPrice) {
        totalPrice.textContent = total;
    }
}

// Modal System
function initModal() {
    const trailerBtn = document.getElementById('trailerBtn');
    const trailerModal = document.getElementById('trailerModal');
    const closeModal = document.querySelector('.close-modal');
    
    if (trailerBtn && trailerModal) {
        trailerBtn.addEventListener('click', function() {
            trailerModal.style.display = 'flex';
        });
    }
    
    if (closeModal) {
        closeModal.addEventListener('click', function() {
            trailerModal.style.display = 'none';
        });
    }
    
    // Close modal when clicking outside
    if (trailerModal) {
        trailerModal.addEventListener('click', function(e) {
            if (e.target === trailerModal) {
                trailerModal.style.display = 'none';
            }
        });
    }
    
    console.log('Modal system initialized');
}

// Navigation System
function initNavigation() {
    // Smooth scrolling for navigation links
    const navLinks = document.querySelectorAll('nav a');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId.startsWith('#')) {
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({ 
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });
    
    // Update active navigation link on scroll
    window.addEventListener('scroll', function() {
        const sections = document.querySelectorAll('section');
        const navLinks = document.querySelectorAll('nav a');
        
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (pageYOffset >= sectionTop - 100) {
                current = section.getAttribute('id');
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });
    
    console.log('Navigation system initialized');
}

// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="notification-close">&times;</button>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#e74c3c' : type === 'success' ? '#2ecc71' : type === 'warning' ? '#f39c12' : '#3498db'};
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 1000;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideIn 0.3s ease-out;
    `;
    
    // Add close button styles
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.style.cssText = `
        background: none;
        border: none;
        color: white;
        font-size: 1.2rem;
        cursor: pointer;
        padding: 0;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    
    // Add animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    // Add to page
    document.body.appendChild(notification);
    
    // Close button event
    closeBtn.addEventListener('click', function() {
        notification.style.animation = 'slideOut 0.3s ease-in forwards';
        setTimeout(() => {
            notification.remove();
        }, 300);
    });
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOut 0.3s ease-in forwards';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }
    }, 5000);
}

// Simulate Payment Process
function simulatePayment() {
    const selectedSeats = document.querySelectorAll('.seat.selected');
    const movie = document.getElementById('movieSelect').value;
    const totalPrice = document.getElementById('totalPrice').textContent;
    
    const seatNumbers = Array.from(selectedSeats).map(seat => seat.textContent).join(', ');
    
    showNotification('Processing payment...', 'info');
    
    // Simulate API call
    setTimeout(() => {
        showNotification(`Booking confirmed! ${movie} - Seats: ${seatNumbers} - Total: K${totalPrice}`, 'success');
        
        // Reset form
        document.getElementById('movieSelect').value = '';
        document.getElementById('ticketCount').value = '1';
        
        // Clear selected seats
        const selectedSeats = document.querySelectorAll('.seat.selected');
        selectedSeats.forEach(seat => {
            seat.classList.remove('selected');
            seat.classList.add('available');
        });
        
        updateBookingSummary();
    }, 2000);
}

// Add slideOut animation
const slideOutStyle = document.createElement('style');
slideOutStyle.textContent = `
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(slideOutStyle);
// Payment Method Toggle
document.getElementById("payment").addEventListener("change", function() {
  const paymentDetails = document.getElementById("paymentDetails");
  const mobileFields = document.getElementById("mobileMoneyFields");
  const cardFields = document.getElementById("creditCardFields");

  paymentDetails.classList.remove("hidden");
  mobileFields.classList.add("hidden");
  cardFields.classList.add("hidden");

  if (["airtel", "mtn", "zamtel"].includes(this.value)) {
    mobileFields.classList.remove("hidden");
  } else if (this.value === "creditcard") {
    cardFields.classList.remove("hidden");
  } else {
    paymentDetails.classList.add("hidden");
  }
});
