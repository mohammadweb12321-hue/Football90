const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const Ticket = require('../models/Ticket');
const User = require('../models/user');

// ایجاد تیکت جدید (فقط کاربران عادی)
router.post('/create', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { subject, department, message, priority } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'موضوع و پیام الزامی است' });
    }

    const user = await User.findById(userId).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    // بررسی تعداد تیکت‌های باز کاربر
    const openTickets = await Ticket.countDocuments({
      user: userId,
      status: { $in: ['pending', 'answered'] }
    });

    if (openTickets >= 5) {
      return res.status(400).json({ 
        success: false, 
        message: 'حداکثر 5 تیکت باز می‌توانید داشته باشید' 
      });
    }

    // اصلاح: دپارتمان پیش‌فرض اگر مقدار معتبر نباشد
    const validDepartments = ['پشتیبانی', 'فنی', 'مالی', 'عمومی'];
    const ticketDepartment = (department && validDepartments.includes(department)) 
      ? department 
      : 'پشتیبانی';

    // اصلاح: اولویت معتبر
    const validPriorities = ['low', 'medium', 'high'];
    const ticketPriority = (priority && validPriorities.includes(priority)) 
      ? priority 
      : 'medium';

    const ticket = new Ticket({
      user: userId,
      username: user.teamName || user.username,
      subject,
      department: ticketDepartment,
      message,
      priority: ticketPriority,
      messages: [{
        sender: 'user',
        message
      }]
    });

    await ticket.save();

    res.json({
      success: true,
      message: 'تیکت با موفقیت ایجاد شد',
      ticket: {
        _id: ticket._id,
        subject: ticket.subject,
        status: ticket.status,
        department: ticket.department,
        priority: ticket.priority,
        createdAt: ticket.createdAt
      }
    });
  } catch (error) {
    console.error('Error creating ticket:', error);
    res.status(500).json({ success: false, message: 'خطا در ایجاد تیکت: ' + error.message });
  }
});

// دریافت تیکت‌های کاربر
router.get('/my-tickets', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    
    const tickets = await Ticket.find({ user: userId })
      .sort({ createdAt: -1 })
      .select('subject status department priority createdAt messages lastReplyAt')
      .lean();

    res.json({
      success: true,
      tickets: tickets.map(t => ({
        _id: t._id,
        subject: t.subject,
        status: t.status,
        statusText: t.status === 'pending' ? 'در انتظار پاسخ' : 
                    t.status === 'answered' ? 'پاسخ داده شده' : 'بسته شده',
        department: t.department,
        priority: t.priority,
        priorityText: t.priority === 'high' ? 'بالا' : t.priority === 'medium' ? 'متوسط' : 'پایین',
        date: t.createdAt,
        messages: t.messages || [],
        lastReplyAt: t.lastReplyAt
      })),
      total: tickets.length
    });
  } catch (error) {
    console.error('Error getting my tickets:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت تیکت‌ها: ' + error.message });
  }
});

// دریافت جزئیات یک تیکت (کاربر یا ادمین)
router.get('/:id', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const isAdmin = req.user.role === 'admin';
    
    const ticket = await Ticket.findById(req.params.id).lean();
    
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'تیکت یافت نشد' });
    }

    // کاربران فقط تیکت‌های خود را می‌بینند، ادمین همه را می‌بیند
    if (!isAdmin && ticket.user.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'دسترسی ندارید' });
    }

    res.json({
      success: true,
      ticket: {
        _id: ticket._id,
        user: ticket.user,
        username: ticket.username,
        subject: ticket.subject,
        status: ticket.status,
        department: ticket.department,
        priority: ticket.priority,
        messages: ticket.messages || [],
        createdAt: ticket.createdAt,
        lastReplyAt: ticket.lastReplyAt,
        assignedTo: ticket.assignedTo
      }
    });
  } catch (error) {
    console.error('Error getting ticket:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت تیکت: ' + error.message });
  }
});

// ارسال پاسخ به تیکت (ادمین یا کاربر)
router.post('/:id/reply', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const isAdmin = req.user.role === 'admin';
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'پیام الزامی است' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'تیکت یافت نشد' });
    }

    // کاربران فقط تیکت‌های خود را می‌توانند پاسخ دهند
    if (!isAdmin && ticket.user.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'دسترسی ندارید' });
    }

    ticket.messages.push({
      sender: isAdmin ? 'admin' : 'user',
      message,
      createdAt: new Date()
    });

    ticket.lastReplyAt = new Date();
    ticket.status = 'answered';

    await ticket.save();

    res.json({
      success: true,
      message: 'پاسخ ارسال شد',
      ticket: {
        _id: ticket._id,
        messages: ticket.messages,
        status: ticket.status,
        lastReplyAt: ticket.lastReplyAt
      }
    });
  } catch (error) {
    console.error('Error replying to ticket:', error);
    res.status(500).json({ success: false, message: 'خطا در ارسال پاسخ: ' + error.message });
  }
});

// دریافت تمام تیکت‌ها (فقط ادمین)
router.get('/admin/all', authMiddleware(['admin']), async (req, res) => {
  try {
    const { status, department, search, page = 1, limit = 50 } = req.query;
    
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (department && department !== 'all') filter.department = department;
    if (search) {
      filter.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .select('user username subject status department priority createdAt lastReplyAt messages')
        .lean(),
      Ticket.countDocuments(filter)
    ]);

    // دریافت اطلاعات کاربران
    const userIds = tickets.map(t => t.user);
    const users = await User.find({ _id: { $in: userIds } }).select('_id teamName username').lean();
    const userMap = {};
    users.forEach(u => { userMap[u._id.toString()] = u; });

    res.json({
      success: true,
      tickets: tickets.map(t => ({
        _id: t._id,
        user: t.user,
        username: t.username || (userMap[t.user.toString()]?.teamName || userMap[t.user.toString()]?.username || 'ناشناخته'),
        subject: t.subject,
        status: t.status,
        statusText: t.status === 'pending' ? 'در انتظار پاسخ' : 
                    t.status === 'answered' ? 'پاسخ داده شده' : 'بسته شده',
        department: t.department,
        priority: t.priority,
        priorityText: t.priority === 'high' ? 'بالا' : t.priority === 'medium' ? 'متوسط' : 'پایین',
        date: t.createdAt,
        lastReplyAt: t.lastReplyAt,
        messages: t.messages || []
      })),
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error getting all tickets:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت تیکت‌ها: ' + error.message });
  }
});

// آپدیت وضعیت تیکت (ادمین)
router.put('/admin/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { status, assignedTo } = req.body;

    const update = {};
    if (status) update.status = status;
    if (assignedTo) update.assignedTo = assignedTo;

    await Ticket.findByIdAndUpdate(req.params.id, update);

    res.json({
      success: true,
      message: 'تیکت آپدیت شد'
    });
  } catch (error) {
    console.error('Error updating ticket:', error);
    res.status(500).json({ success: false, message: 'خطا در آپدیت تیکت: ' + error.message });
  }
});

// حذف تیکت (ادمین)
router.delete('/admin/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    await Ticket.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'تیکت حذف شد' });
  } catch (error) {
    console.error('Error deleting ticket:', error);
    res.status(500).json({ success: false, message: 'خطا در حذف تیکت: ' + error.message });
  }
});

// آمار تیکت‌ها (ادمین)
router.get('/admin/stats', authMiddleware(['admin']), async (req, res) => {
  try {
    const stats = await Ticket.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const departmentStats = await Ticket.aggregate([
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalTickets = await Ticket.countDocuments();
    const openTickets = await Ticket.countDocuments({ status: { $in: ['pending', 'answered'] } });
    const closedTickets = await Ticket.countDocuments({ status: 'closed' });

    res.json({
      success: true,
      stats: {
        total: totalTickets,
        open: openTickets,
        closed: closedTickets,
        byStatus: Object.fromEntries(stats.map(s => [s._id, s.count])),
        byDepartment: Object.fromEntries(departmentStats.map(s => [s._id, s.count]))
      }
    });
  } catch (error) {
    console.error('Error getting ticket stats:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت آمار: ' + error.message });
  }
});

module.exports = router;
