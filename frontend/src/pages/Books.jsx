import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiSearch, FiBookOpen, FiUser, FiCalendar, FiBook, FiBell } from 'react-icons/fi'
import { getAllBooks } from '../store/slices/bookSlice'
import { createBorrowRequest, clearMessage } from '../store/slices/borrowSlice'
import Header from '../components/layout/Header'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import axios from 'axios'

const Books = () => {
  const dispatch = useDispatch()
  const { books, loading } = useSelector((state) => state.book)
  const { message, error } = useSelector((state) => state.borrow)
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredBooks, setFilteredBooks] = useState([])
  const [borrowingBookId, setBorrowingBookId] = useState(null)
  const [notifyingBookId, setNotifyingBookId] = useState(null)
  const [notificationStatus, setNotificationStatus] = useState({})

  useEffect(() => {
    dispatch(getAllBooks())
    // Check notification status for all books with zero quantity
    checkAllNotificationStatuses()
  }, [dispatch])
  
  // Check if user is in notification queue for books with zero quantity
  const checkAllNotificationStatuses = async () => {
    if (!books) return
    
    const zeroQuantityBooks = books.filter(book => book.quantity === 0)
    
    for (const book of zeroQuantityBooks) {
      try {
        const response = await axios.get(`/api/v1/notification/books/${book.id}/notify`, {
          withCredentials: true
        })
        
        setNotificationStatus(prev => ({
          ...prev,
          [book.id]: response.data.isInQueue
        }))
      } catch (error) {
        console.error("Error checking notification status:", error)
      }
    }
  }

  useEffect(() => {
    if (books) {
      const filtered = books.filter(book =>
        book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredBooks(filtered)
    }
  }, [books, searchTerm])

  useEffect(() => {
    if (message) {
      toast.success(message)
      dispatch(clearMessage())
      setBorrowingBookId(null)
    }
    if (error) {
      toast.error(error)
      dispatch(clearMessage())
      setBorrowingBookId(null)
    }
  }, [message, error, dispatch])

  const handleBorrowRequest = async (bookId) => {
    setBorrowingBookId(bookId)
    dispatch(createBorrowRequest(bookId))
  }
  
  const handleNotifyRequest = async (bookId) => {
    setNotifyingBookId(bookId)
    
    try {
      const response = await axios.post(`/api/v1/notification/books/${bookId}/notify`, {}, {
        withCredentials: true
      })
      
      toast.success(response.data.message)
      setNotificationStatus(prev => ({
        ...prev,
        [bookId]: true
      }))
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to join notification queue")
    } finally {
      setNotifyingBookId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Book Catalog</h1>
          <p className="mt-2 text-gray-600">
            Explore our collection of books
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiSearch className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search books..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
        </div>

        {/* Books Grid */}
        {filteredBooks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredBooks.map((book) => (
              <div key={book.id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <div className="flex items-center justify-center w-full h-32 bg-gray-100 rounded-lg mb-4">
                    <FiBookOpen className="h-12 w-12 text-gray-400" />
                  </div>
                  
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                    {book.title}
                  </h3>
                  
                  <div className="flex items-center text-sm text-gray-600 mb-2">
                    <FiUser className="h-4 w-4 mr-1" />
                    <span>{book.author}</span>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                    {book.description}
                  </p>
                  
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center text-sm text-gray-500">
                      <FiCalendar className="h-4 w-4 mr-1" />
                      <span>Qty: {book.quantity}</span>
                    </div>
                    
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      book.availability
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {book.availability ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                  
                  {/* Borrow or Notify Button */}
                  {book.quantity > 0 ? (
                    <button
                      onClick={() => handleBorrowRequest(book.id)}
                      disabled={borrowingBookId === book.id}
                      className="w-full flex items-center justify-center px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {borrowingBookId === book.id ? (
                        <>
                          <LoadingSpinner size="sm" />
                          <span className="ml-2">Requesting...</span>
                        </>
                      ) : (
                        <>
                          <FiBook className="h-4 w-4 mr-2" />
                          Borrow
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleNotifyRequest(book.id)}
                      disabled={notifyingBookId === book.id || notificationStatus[book.id]}
                      className="w-full flex items-center justify-center px-4 py-2 bg-amber-600 text-white text-sm font-medium rounded-md hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {notifyingBookId === book.id ? (
                        <>
                          <LoadingSpinner size="sm" />
                          <span className="ml-2">Processing...</span>
                        </>
                      ) : notificationStatus[book.id] ? (
                        <>
                          <FiBell className="h-4 w-4 mr-2" />
                          Notification Requested
                        </>
                      ) : (
                        <>
                          <FiBell className="h-4 w-4 mr-2" />
                          Notify Me When Available
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <FiBookOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No books found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'Try adjusting your search terms.' : 'No books are available at the moment.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Books
