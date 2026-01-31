import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'Privacy Policy | Appvip',
    description: 'Privacy policy and data protection information for Appvip',
};

export default function PrivacyPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl p-8 md:p-12">
                <Link
                    href="/login"
                    className="inline-flex items-center text-brand-500 hover:text-brand-600 mb-6 transition-colors"
                >
                    <svg
                        className="w-5 h-5 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10 19l-7-7m0 0l7-7m-7 7h18"
                        />
                    </svg>
                    Quay lại
                </Link>

                <h1 className="text-4xl font-bold text-slate-900 mb-4">
                    Chính Sách Bảo Mật
                </h1>
                <p className="text-slate-600 mb-8">
                    Cập nhật lần cuối: {new Date().toLocaleDateString('vi-VN')}
                </p>

                <div className="prose prose-slate max-w-none">
                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            1. Giới Thiệu
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Appvip cam kết bảo vệ quyền riêng tư của bạn. Chính sách này giải
                            thích cách chúng tôi thu thập, sử dụng, bảo vệ và chia sẻ thông tin cá
                            nhân của bạn khi sử dụng dịch vụ của chúng tôi.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            2. Thông Tin Chúng Tôi Thu Thập
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi thu thập các loại thông tin sau:
                        </p>

                        <h3 className="text-xl font-semibold text-slate-700 mt-6 mb-3">
                            2.1. Thông Tin Cá Nhân
                        </h3>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Email và tên đăng nhập</li>
                            <li>Thông tin thanh toán (được xử lý bởi đối tác bảo mật)</li>
                            <li>Thông tin hồ sơ người dùng</li>
                        </ul>

                        <h3 className="text-xl font-semibold text-slate-700 mt-6 mb-3">
                            2.2. Thông Tin Sử Dụng
                        </h3>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Nội dung trò chuyện với AI</li>
                            <li>Hình ảnh được tạo hoặc chỉnh sửa</li>
                            <li>Lịch sử sử dụng dịch vụ</li>
                            <li>Thống kê và phân tích</li>
                        </ul>

                        <h3 className="text-xl font-semibold text-slate-700 mt-6 mb-3">
                            2.3. Thông Tin Kỹ Thuật
                        </h3>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Địa chỉ IP</li>
                            <li>Loại trình duyệt và thiết bị</li>
                            <li>Cookie và công nghệ theo dõi tương tự</li>
                            <li>Dữ liệu nhật ký máy chủ</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            3. Cách Chúng Tôi Sử Dụng Thông Tin
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Thông tin của bạn được sử dụng để:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Cung cấp và duy trì dịch vụ</li>
                            <li>Cải thiện và phát triển tính năng mới</li>
                            <li>Xử lý thanh toán và quản lý đăng ký</li>
                            <li>Gửi thông báo quan trọng về dịch vụ</li>
                            <li>Phân tích và tối ưu hiệu suất</li>
                            <li>Bảo vệ an ninh và phòng chống gian lận</li>
                            <li>Tuân thủ nghĩa vụ pháp lý</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            4. Chia Sẻ Thông Tin
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi KHÔNG bán thông tin cá nhân của bạn. Thông tin có thể được
                            chia sẻ với:
                        </p>

                        <h3 className="text-xl font-semibold text-slate-700 mt-6 mb-3">
                            4.1. Nhà Cung Cấp Dịch Vụ
                        </h3>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Google (xác thực OAuth)</li>
                            <li>Đối tác thanh toán (Stripe, PayOS)</li>
                            <li>Nhà cung cấp lưu trữ đám mây</li>
                            <li>Dịch vụ phân tích và giám sát</li>
                        </ul>

                        <h3 className="text-xl font-semibold text-slate-700 mt-6 mb-3">
                            4.2. Yêu Cầu Pháp Lý
                        </h3>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi có thể tiết lộ thông tin khi được yêu cầu bởi pháp luật hoặc
                            để bảo vệ quyền và an toàn của chúng tôi và người dùng.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            5. Bảo Mật Dữ Liệu
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi áp dụng các biện pháp bảo mật tiêu chuẩn ngành:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Mã hóa dữ liệu khi truyền tải (HTTPS/TLS)</li>
                            <li>Mã hóa dữ liệu nhạy cảm khi lưu trữ</li>
                            <li>Xác thực và phân quyền nghiêm ngặt</li>
                            <li>Giám sát và phát hiện xâm nhập</li>
                            <li>Sao lưu dữ liệu định kỳ</li>
                            <li>Kiểm tra bảo mật thường xuyên</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            6. Lưu Trữ Dữ Liệu
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi lưu trữ thông tin của bạn:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Trong thời gian bạn duy trì tài khoản</li>
                            <li>Theo yêu cầu pháp lý (nếu có)</li>
                            <li>Cho đến khi bạn yêu cầu xóa</li>
                        </ul>
                        <p className="text-slate-600 leading-relaxed mt-4">
                            Dữ liệu được lưu trữ trên các máy chủ an toàn tại các trung tâm dữ liệu
                            đáng tin cậy.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            7. Quyền Của Bạn
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Bạn có quyền:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Truy cập và xem thông tin cá nhân của bạn</li>
                            <li>Sửa đổi hoặc cập nhật thông tin</li>
                            <li>Xóa tài khoản và dữ liệu liên quan</li>
                            <li>Xuất dữ liệu của bạn (data portability)</li>
                            <li>Phản đối việc xử lý dữ liệu</li>
                            <li>Rút lại sự đồng ý (khi áp dụng)</li>
                        </ul>
                        <p className="text-slate-600 leading-relaxed mt-4">
                            Để thực hiện các quyền này, vui lòng liên hệ với chúng tôi qua email
                            hỗ trợ.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            8. Cookie và Công Nghệ Theo Dõi
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi sử dụng cookie và công nghệ tương tự để:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Duy trì phiên đăng nhập</li>
                            <li>Ghi nhớ tùy chọn của bạn</li>
                            <li>Phân tích lưu lượng truy cập</li>
                            <li>Cải thiện trải nghiệm người dùng</li>
                        </ul>
                        <p className="text-slate-600 leading-relaxed mt-4">
                            Bạn có thể quản lý cookie qua cài đặt trình duyệt, nhưng một số tính
                            năng có thể không hoạt động nếu cookie bị vô hiệu hóa.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            9. Quyền Riêng Tư Trẻ Em
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Dịch vụ của chúng tôi không dành cho người dưới 13 tuổi. Chúng tôi
                            không cố ý thu thập thông tin từ trẻ em. Nếu bạn là phụ huynh và phát
                            hiện con mình đã cung cấp thông tin cho chúng tôi, vui lòng liên hệ để
                            chúng tôi xóa thông tin đó.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            10. Chuyển Giao Dữ Liệu Quốc Tế
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Dữ liệu của bạn có thể được xử lý ở các quốc gia khác nhau. Chúng tôi
                            đảm bảo rằng việc chuyển giao này tuân thủ các quy định bảo vệ dữ liệu
                            hiện hành và có các biện pháp bảo vệ phù hợp.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            11. Thay Đổi Chính Sách
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi có thể cập nhật chính sách này định kỳ. Thay đổi quan trọng sẽ
                            được thông báo qua email hoặc thông báo trên nền tảng. Ngày cập nhật
                            cuối cùng sẽ được hiển thị ở đầu trang.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            12. Liên Hệ
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Nếu có câu hỏi về chính sách bảo mật này hoặc muốn thực hiện quyền của
                            bạn:
                        </p>
                        <div className="bg-slate-50 p-6 rounded-lg space-y-3">
                            <p className="text-slate-700">
                                <strong>Email:</strong> privacy@appvip.vn
                            </p>
                            <p className="text-slate-700">
                                <strong>Support:</strong> support@appvip.vn
                            </p>
                        </div>
                    </section>

                    <div className="mt-12 p-6 bg-blue-50 border-l-4 border-blue-500 rounded">
                        <p className="text-slate-700 leading-relaxed">
                            <strong>Lưu ý:</strong> Chúng tôi cam kết bảo vệ quyền riêng tư của
                            bạn. Nếu có bất kỳ lo ngại nào về cách chúng tôi xử lý dữ liệu của bạn,
                            vui lòng liên hệ với chúng tôi ngay lập tức.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
