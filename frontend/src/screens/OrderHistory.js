import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../components/AuthContext';
import { STATUS_LABELS, STATUS_STYLES } from '../orderStatus';

export default function OrderHistory() {
    const [orders, setOrders] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');
    const [orderMessage, setOrderMessage] = useState(null);
    const [loadingOrderId, setLoadingOrderId] = useState(null);
    const navigate = useNavigate();
    const { user, loading, setUser } = useAuth();

    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const fetchOrderHistory = useCallback(async () => {
        try {
            setOrders(await api('/order-history'));
        } catch (error) {
            console.error('Error fetching order history:', error);
            if (error.status === 401) {
                setUser(null);
                navigate('/login');
                return;
            }
            setErrorMessage(error.status ? 'Error fetching order history. Please try again later.' : error.message);
        }
    }, [navigate, setUser]);

    useEffect(() => {
        if (loading) return; // still checking the session
        if (!user) {
            navigate('/login');
            return;
        }
        fetchOrderHistory();
    }, [loading, user, navigate, fetchOrderHistory]);

    const handleReorder = async (order) => {
        setLoadingOrderId(order._id);
        setOrderMessage(null);

        try {
            const response = await api('/reorder', { method: 'POST', body: { orderId: order._id } });

            if (response.success) {
                setOrderMessage({ orderId: order._id, type: 'success', message: 'Reorder successful!' });
                // Proud :')
                // setLoadingOrderId(null);  // Clear loading state after processing
                await delay(3000);
                setOrderMessage(null);
                fetchOrderHistory();  // Refetch order history to update the UI
            }
        } catch (error) {
            console.error('Error reordering:', error);
            setOrderMessage({ orderId: order._id, type: 'error', message: error.status === 400 ? error.message : 'Failed to reorder. Please try again.' });
        } finally {
            setLoadingOrderId(null);  // Clear loading state after processing
        }
    };

    if (errorMessage) {
        return <p>{errorMessage}</p>;
    }

    if (orders.length === 0) {
        return (
            <div className="container mt-5">
                <div className="d-flex align-items-center">
                    <span>
                        <Link to="/">
                            <img
                                src={process.env.PUBLIC_URL + "/logo/Clear Logo.png"}
                                alt="Logo"
                                className="navbar-brand"
                                style={{ maxWidth: "75px", maxHeight: "75px" }}
                            />
                        </Link>
                    </span>
                    <span>
                        <h2 className="text-center" style={{ marginLeft: "425px" }}>Your Order History</h2>
                    </span>
                </div>
                <p>No order history found.</p>
            </div>
        )
    }

    return (
        <div className="container mt-5">
            <div className="d-flex align-items-center">
                <span>
                    <Link to="/">
                        <img
                            src={process.env.PUBLIC_URL + "/logo/Clear Logo.png"}
                            alt="Logo"
                            className="navbar-brand"
                            style={{ maxWidth: "75px", maxHeight: "75px" }}
                        />
                    </Link>
                </span>
                <span>
                    <h2 className="text-center" style={{ marginLeft: "425px" }}>Your Order History</h2>
                </span>
            </div>

            {/* Toast-like notification for reorder success/error */}
            {orderMessage && (
                <div className={`alert alert-${orderMessage.type === 'success' ? 'success' : 'danger'} text-center`}>
                    {orderMessage.message}
                </div>
            )}

            <ul className="list-group">
                {orders.map((order) => (
                    <li key={order._id} className="list-group-item mb-3 shadow-sm p-3">
                        <div className="order-summary">
                            <h5 className="mb-3">Order Date: {new Date(order.date).toLocaleDateString()}</h5>
                            <p>
                                <strong>Status:</strong>{' '}
                                <span className={`badge bg-${STATUS_STYLES[order.status || 'placed'] || 'secondary'}`}>
                                    {STATUS_LABELS[order.status || 'placed'] || order.status}
                                </span>
                            </p>
                            <p><strong>Total Price:</strong> ${order.totalPrice}</p>
                            <p><strong>Payment:</strong> {order.paymentMethod === 'cash' || !order.paymentMethod ? 'Cash on delivery' : order.paymentMethod}</p>
                            <p><strong>Delivery Address:</strong> {order.address}</p>
                        </div>

                        <div className="order-items">
                            <h6>Items Ordered:</h6>
                            <ul className="list-group mb-3">
                                {order.items.map((item, index) => (
                                    <li key={index} className="list-group-item">
                                        {item.name} (x{item.qty}) - ${item.price} ({item.size || 'N/A'})
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Reorder Button */}
                        <button
                            className="btn btn-success"
                            onClick={() => handleReorder(order)}
                            disabled={loadingOrderId === order._id}  // Disable button while processing
                        >
                            {loadingOrderId === order._id ? 'Processing...' : 'Reorder'}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
