
import { useState, useEffect } from "react";
import Login from "./Login";
import { io } from "socket.io-client";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  BookMarked,
  ClipboardList,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle,
  AlertCircle,
  MoreHorizontal,
  Library,
  CalendarDays,
  Menu,
} from "lucide-react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const activities = [
  {
    icon: BookOpen,
    title: "New book added",
    detail: "Clean Code was added to the collection",
    time: "10 minutes ago",
    color: "purple",
  },
  {
    icon: Users,
    title: "New member registered",
    detail: "A new student joined the library",
    time: "35 minutes ago",
    color: "blue",
  },
  {
    icon: CheckCircle,
    title: "Book returned",
    detail: "Atomic Habits was returned",
    time: "1 hour ago",
    color: "green",
  },
  {
    icon: AlertCircle,
    title: "Overdue reminder",
    detail: "A borrowed book is past its due date",
    time: "2 hours ago",
    color: "orange",
  },
];

function App() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loggedInRole, setLoggedInRole] = useState("");
  const [bookList, setBookList] = useState([]);
  const [borrowingRecords, setBorrowingRecords] = useState([]);
  const [apiError, setApiError] = useState("");
  const [showAddBook, setShowAddBook] = useState(false);
  const [editingBookId, setEditingBookId] = useState(null);
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookAuthor, setNewBookAuthor] = useState("");
  const [newBookCategory, setNewBookCategory] = useState("");

  const loadBooks = async () => {
    const token = sessionStorage.getItem("token");

    const response = await fetch(`${API_URL}/api/books`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to load books");
    }

    const data = await response.json();
    setBookList(data);
  };

  const loadBorrowings = async () => {
    const token = sessionStorage.getItem("token");

    const response = await fetch(`${API_URL}/api/borrowings`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to load borrowing records");
    }

    const data = await response.json();

    const records = data.map((record) => ({
      id: record._id,
      bookId: record.book?._id,
      bookTitle: record.book?.title || "Unknown Book",
      studentName: record.student?.name || "Unknown Student",
      borrowDate: new Date(record.borrowDate).toLocaleDateString(),
      status: record.status,
    }));

    setBorrowingRecords(records);
  };

  useEffect(() => {
    if (!isLoggedIn) return;

    const loadData = async () => {
      try {
        setApiError("");
        await Promise.all([loadBooks(), loadBorrowings()]);
      } catch (error) {
        setApiError(error.message);
      }
    };

    loadData();
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn || !import.meta.env.DEV) return;

    const socket = io("http://localhost:5000");

    const refreshData = async () => {
      try {
        await Promise.all([loadBooks(), loadBorrowings()]);
        setApiError("");
      } catch (error) {
        setApiError(error.message);
      }
    };

    socket.on("borrowingUpdated", refreshData);
    socket.on("booksUpdated", refreshData);

    return () => {
      socket.disconnect();
    };
  }, [isLoggedIn]);

  const filteredBooks = bookList.filter((book) =>
    `${book.title} ${book.author} ${book.category}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const handleAddBook = async (e) => {
    e.preventDefault();

    if (
      !newBookTitle.trim() ||
      !newBookAuthor.trim() ||
      !newBookCategory.trim()
    ) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/books`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          title: newBookTitle.trim(),
          author: newBookAuthor.trim(),
          category: newBookCategory.trim(),
          isbn: `ISBN-${Date.now()}`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add book");
      }

      setBookList((currentBooks) => [...currentBooks, data]);
      setNewBookTitle("");
      setNewBookAuthor("");
      setNewBookCategory("");
      setShowAddBook(false);
      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleDeleteBook = async (bookId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this book?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/api/books/${bookId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("token")}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete book");
      }

      setBookList((currentBooks) =>
        currentBooks.filter((book) => book._id !== bookId)
      );

      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleUpdateBook = async (e) => {
    e.preventDefault();

    if (
      !newBookTitle.trim() ||
      !newBookAuthor.trim() ||
      !newBookCategory.trim()
    ) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/books/${editingBookId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            title: newBookTitle.trim(),
            author: newBookAuthor.trim(),
            category: newBookCategory.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update book");
      }

      setBookList((currentBooks) =>
        currentBooks.map((book) =>
          book._id === editingBookId ? data : book
        )
      );

      setNewBookTitle("");
      setNewBookAuthor("");
      setNewBookCategory("");
      setEditingBookId(null);
      setShowAddBook(false);
      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleEditBook = (book) => {
    setEditingBookId(book._id);
    setNewBookTitle(book.title);
    setNewBookAuthor(book.author);
    setNewBookCategory(book.category);
    setShowAddBook(true);
  };

  const handleToggleBookStatus = async (bookId) => {
    const selectedBook = bookList.find(
      (book) => book._id === bookId
    );

    if (!selectedBook) return;

    const token = sessionStorage.getItem("token");

    try {
      if (selectedBook.status === "Available") {
        const response = await fetch(`${API_URL}/api/borrowings`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ bookId }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to borrow book");
        }

        setBookList((books) =>
          books.map((book) =>
            book._id === bookId
              ? { ...book, status: "Borrowed" }
              : book
          )
        );

        setBorrowingRecords((records) => [
          {
            id: data._id,
            bookId: data.book._id,
            bookTitle: data.book.title,
            studentName: data.student.name,
            borrowDate: new Date(data.borrowDate).toLocaleDateString(),
            status: data.status,
          },
          ...records,
        ]);
      } else {
        const activeRecord = borrowingRecords.find(
          (record) =>
            record.bookId === bookId &&
            record.status === "Borrowed"
        );

        if (!activeRecord) {
          throw new Error("No active borrowing record found for this book");
        }

        const response = await fetch(
          `${API_URL}/api/borrowings/${activeRecord.id}/return`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to return book");
        }

        setBookList((books) =>
          books.map((book) =>
            book._id === bookId
              ? { ...book, status: "Available" }
              : book
          )
        );

        setBorrowingRecords((records) =>
          records.map((record) =>
            record.id === activeRecord.id
              ? { ...record, status: "Returned" }
              : record
          )
        );
      }

      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    setIsLoggedIn(false);
    setLoggedInRole("");
    setBookList([]);
    setBorrowingRecords([]);
    setApiError("");
  };

  if (!isLoggedIn) {
    return (
      <Login
        onLogin={(role) => {
          setLoggedInRole(role);
          setIsLoggedIn(true);
        }}
      />
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Library size={23} />
          </div>
          <div>
            <h2>
              Libra<span>Core</span>
            </h2>
            <p>LIBRARY MANAGEMENT</p>
          </div>
        </div>

        <div className="sidebar-label">MAIN MENU</div>

        <nav className="navigation">
          <a className="nav-link active" href="#dashboard">
            <LayoutDashboard size={19} />
            Dashboard
          </a>
          <a className="nav-link" href="#books">
            <BookOpen size={19} />
            Books
          </a>
          <a className="nav-link" href="#members">
            <Users size={19} />
            Members
          </a>
          <a className="nav-link" href="#borrowings">
            <BookMarked size={19} />
            Borrowings
          </a>
          <a className="nav-link" href="#reports">
            <ClipboardList size={19} />
            Reports
          </a>
        </nav>

        <div className="sidebar-label settings-label">PREFERENCES</div>

        <nav className="navigation">
          <a className="nav-link" href="#settings">
            <Settings size={19} />
            Settings
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <h4>Need assistance?</h4>
            <p>Contact your system administrator for support.</p>
            <button>Get help</button>
          </div>

          <div className="profile">
            <div className="avatar">AD</div>
            <div className="profile-info">
              <strong>
                {loggedInRole === "Admin" ? "Admin User" : "Student User"}
              </strong>
              <span>{loggedInRole}</span>
            </div>
            <MoreHorizontal size={20} />
          </div>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Menu">
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            Pages <span>/</span> <strong>Dashboard</strong>
          </div>

          <div className="topbar-right">
            <div className="search-box">
              <Search size={17} />
              <input placeholder="Search anything..." />
              <kbd>⌘ K</kbd>
            </div>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={20} />
              <i />
            </button>

            <div className="top-avatar">AD</div>
          </div>
        </header>

        <section className="page-content">
          {apiError && (
            <div
              style={{
                background: "#fee2e2",
                color: "#b91c1c",
                padding: "12px 16px",
                borderRadius: "8px",
                marginBottom: "16px",
                fontWeight: "600",
              }}
            >
              {apiError}
            </div>
          )}

          <div className="welcome-row">
            <div>
              <p className="eyebrow">OVERVIEW</p>
              <h1>Dashboard</h1>
              <p className="welcome-text">
                Welcome back! Here's what's happening in your library today.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => {
                setEditingBookId(null);
                setNewBookTitle("");
                setNewBookAuthor("");
                setNewBookCategory("");
                setShowAddBook(true);
              }}
            >
              <Plus size={18} />
              Add new book
            </button>
          </div>

          <div className="date-note">
            <CalendarDays size={16} />
            Library overview <span>•</span> Academic year 2026–27
          </div>

          {showAddBook && (
            <div className="panel add-book-panel">
              <div className="panel-header">
                <div>
                  <h2>{editingBookId ? "Edit Book" : "Add a New Book"}</h2>
                  <p>Enter the book details below</p>
                </div>

                <button
                  type="button"
                  className="more-button"
                  onClick={() => {
                    setShowAddBook(false);
                    setEditingBookId(null);
                  }}
                >
                  ×
                </button>
              </div>

              <form
                className="add-book-form"
                onSubmit={editingBookId ? handleUpdateBook : handleAddBook}
              >
                <label>
                  Book title
                  <input
                    value={newBookTitle}
                    onChange={(e) => setNewBookTitle(e.target.value)}
                    placeholder="Enter book title"
                    required
                  />
                </label>

                <label>
                  Author
                  <input
                    value={newBookAuthor}
                    onChange={(e) => setNewBookAuthor(e.target.value)}
                    placeholder="Enter author name"
                    required
                  />
                </label>

                <label>
                  Category
                  <input
                    value={newBookCategory}
                    onChange={(e) => setNewBookCategory(e.target.value)}
                    placeholder="Enter category"
                    required
                  />
                </label>

                <button className="primary-button" type="submit">
                  {editingBookId ? "Update Book" : "Save Book"}
                </button>
              </form>
            </div>
          )}

          <section className="stats-grid">
            <StatCard
              title="Total Books"
              value="12,480"
              change="+12.5%"
              note="from last month"
              icon={BookOpen}
              color="purple"
              direction="up"
            />
            <StatCard
              title="Active Members"
              value="2,845"
              change="+8.2%"
              note="from last month"
              icon={Users}
              color="blue"
              direction="up"
            />
            <StatCard
              title="Books Borrowed"
              value="1,256"
              change="+5.4%"
              note="from last month"
              icon={BookMarked}
              color="orange"
              direction="up"
            />
            <StatCard
              title="Overdue Books"
              value="38"
              change="-2.1%"
              note="from last month"
              icon={Clock}
              color="green"
              direction="down"
            />
          </section>

          <section className="content-grid">
            <div id="books" className="panel books-panel">
              <div className="panel-header">
                <div>
                  <h2>Recent Books</h2>
                  <p>Manage your library collection</p>
                </div>
                <button className="text-button">
                  View all <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="table-search">
                <Search size={16} />
                <input
                  placeholder="Search books by title or author..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>BOOK DETAILS</th>
                      <th>BOOK ID</th>
                      <th>CATEGORY</th>
                      <th>STATUS</th>
                      <th></th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredBooks.map((book) => (
                      <tr key={book._id}>
                        <td>
                          <strong className="book-title">{book.title}</strong>
                          <span className="book-author">{book.author}</span>
                        </td>

                        <td className="book-id">{book._id}</td>
                        <td>{book.category}</td>

                        <td>
                          <span
                            className={`status ${String(book.status).toLowerCase()}`}
                          >
                            {book.status}
                          </span>
                        </td>

                        <td>
                          {String(book.status).trim().toLowerCase() ===
                          "available" ? (
                            <button
                              className="borrow-button"
                              onClick={() => handleToggleBookStatus(book._id)}
                              type="button"
                            >
                              Borrow
                            </button>
                          ) : borrowingRecords.some(
                              (record) =>
                                record.bookId === book._id &&
                                record.status === "Borrowed"
                            ) ? (
                            <button
                              className="borrow-button"
                              onClick={() => handleToggleBookStatus(book._id)}
                              type="button"
                            >
                              Return
                            </button>
                          ) : null}

                          {loggedInRole === "Admin" && (
                            <>
                              <button
                                className="edit-button"
                                onClick={() => handleEditBook(book)}
                                type="button"
                              >
                                Edit
                              </button>

                              <button
                                className="delete-button"
                                onClick={() => handleDeleteBook(book._id)}
                                type="button"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="table-footer">
                Showing {filteredBooks.length} of {bookList.length} books
                <button>
                  View collection <ArrowUpRight size={14} />
                </button>
              </div>
            </div>

            <div className="panel activity-panel">
              <div className="panel-header">
                <div>
                  <h2>Recent Activity</h2>
                  <p>Latest library updates</p>
                </div>

                <button className="more-button" aria-label="More activity">
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <div className="activity-list">
                {activities.map((activity, index) => {
                  const Icon = activity.icon;

                  return (
                    <div className="activity-item" key={index}>
                      <div className={`activity-icon ${activity.color}`}>
                        <Icon size={17} />
                      </div>

                      <div className="activity-details">
                        <strong>{activity.title}</strong>
                        <p>{activity.detail}</p>
                        <span>{activity.time}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button className="activity-footer">
                View all activity <ArrowUpRight size={15} />
              </button>
            </div>

            <div id="borrowings" className="panel borrowing-panel">
              <div className="panel-header">
                <div>
                  <h2>Borrowing Records</h2>
                  <p>Track borrowed and returned books</p>
                </div>
              </div>

              <div className="borrowing-list">
                {borrowingRecords.length === 0 ? (
                  <p>No borrowing records yet.</p>
                ) : (
                  borrowingRecords.map((record) => (
                    <div className="borrowing-item" key={record.id}>
                      <div>
                        <strong>{record.bookTitle}</strong>
                        <p>Student: {record.studentName}</p>
                        <span>Borrowed: {record.borrowDate}</span>
                      </div>

                      <span
                        className={`status ${record.status.toLowerCase()}`}
                      >
                        {record.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          <footer className="footer">
            <span>© 2026 LibraCore Library Management System</span>
            <span>
              Version 1.0.0 <span className="footer-dot">•</span> Built for
              education
            </span>
          </footer>
        </section>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  change,
  note,
  icon: Icon,
  color,
  direction,
}) {
  const TrendIcon = direction === "up" ? ArrowUpRight : ArrowDownRight;

  return (
    <div className="stat-card">
      <div className="stat-top">
        <div className={`stat-icon ${color}`}>
          <Icon size={21} />
        </div>
        <button className="more-button" aria-label={`More about ${title}`}>
          <MoreHorizontal size={19} />
        </button>
      </div>

      <p className="stat-title">{title}</p>

      <div className="stat-bottom">
        <h2>{value}</h2>
        <span className={`trend ${direction}`}>
          <TrendIcon size={14} /> {change}
        </span>
      </div>

      <span className="stat-note">{note}</span>
    </div>
  );
}

export default App;
