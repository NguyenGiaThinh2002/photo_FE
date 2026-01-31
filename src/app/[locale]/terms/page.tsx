import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'Terms of Service | Appvip',
    description: 'Terms and conditions for using Appvip platform',
};

export default function TermsPage() {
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
                    Điều Khoản Sử Dụng
                </h1>
                <p className="text-slate-600 mb-8">
                    Cập nhật lần cuối: {new Date().toLocaleDateString('vi-VN')}
                </p>

                <div className="prose prose-slate max-w-none">
                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            1. Chấp Nhận Điều Khoản
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Bằng cách truy cập và sử dụng nền tảng Appvip, bạn đồng ý tuân thủ
                            các điều khoản và điều kiện được nêu trong tài liệu này. Nếu bạn không
                            đồng ý với bất kỳ phần nào của các điều khoản này, vui lòng không sử
                            dụng dịch vụ của chúng tôi.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            2. Mô Tả Dịch Vụ
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Appvip cung cấp các dịch vụ trí tuệ nhân tạo bao gồm:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Chat AI với mô hình ngôn ngữ tiên tiến</li>
                            <li>Tạo hình ảnh bằng AI</li>
                            <li>Chỉnh sửa hình ảnh thông minh</li>
                            <li>Các tính năng AI khác được cập nhật thường xuyên</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            3. Tài Khoản Người Dùng
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Bạn có trách nhiệm:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Bảo mật thông tin đăng nhập tài khoản của mình</li>
                            <li>Thông báo ngay cho chúng tôi nếu phát hiện truy cập trái phép</li>
                            <li>Chịu trách nhiệm về mọi hoạt động diễn ra dưới tài khoản của bạn</li>
                            <li>Cung cấp thông tin chính xác và cập nhật</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            4. Sử Dụng Chấp Nhận Được
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Bạn đồng ý KHÔNG sử dụng dịch vụ để:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Vi phạm pháp luật hoặc quyền của người khác</li>
                            <li>Tạo hoặc phân phối nội dung có hại, xúc phạm, hoặc bất hợp pháp</li>
                            <li>Can thiệp vào hoặc phá vỡ hệ thống của chúng tôi</li>
                            <li>Sử dụng dịch vụ cho mục đích thương mại mà không có sự cho phép</li>
                            <li>Thu thập dữ liệu người dùng khác trái phép</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            5. Gói Dịch Vụ và Thanh Toán
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi cung cấp các gói dịch vụ miễn phí và trả phí:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>
                                <strong>Gói Free:</strong> Giới hạn số lượng yêu cầu hàng tháng
                            </li>
                            <li>
                                <strong>Gói Pro:</strong> Mở rộng giới hạn với các tính năng nâng cao
                            </li>
                            <li>
                                <strong>Gói Enterprise:</strong> Không giới hạn với hỗ trợ ưu tiên
                            </li>
                        </ul>
                        <p className="text-slate-600 leading-relaxed mt-4">
                            Thanh toán được xử lý an toàn qua các đối tác thanh toán uy tín. Chính
                            sách hoàn tiền được áp dụng theo từng trường hợp cụ thể.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            6. Quyền Sở Hữu Trí Tuệ
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Nội dung bạn tạo ra bằng dịch vụ của chúng tôi thuộc về bạn. Tuy nhiên,
                            bạn cấp cho chúng tôi quyền sử dụng nội dung đó để cải thiện dịch vụ.
                            Mọi quyền sở hữu trí tuệ đối với nền tảng và công nghệ đều thuộc về
                            Appvip.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            7. Giới Hạn Trách Nhiệm
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Dịch vụ được cung cấp "nguyên trạng". Chúng tôi không chịu trách nhiệm
                            về:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Thiệt hại gián tiếp, ngẫu nhiên, hoặc hậu quả</li>
                            <li>Mất dữ liệu hoặc lợi nhuận</li>
                            <li>Gián đoạn dịch vụ hoặc lỗi kỹ thuật</li>
                            <li>Nội dung được tạo ra bởi AI</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            8. Thay Đổi Điều Khoản
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi có quyền cập nhật các điều khoản này bất kỳ lúc nào. Thay đổi
                            có hiệu lực ngay khi được đăng tải. Việc bạn tiếp tục sử dụng dịch vụ
                            sau khi có thay đổi đồng nghĩa với việc chấp nhận các điều khoản mới.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            9. Chấm Dứt Dịch Vụ
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Chúng tôi có quyền tạm ngừng hoặc chấm dứt quyền truy cập của bạn nếu:
                        </p>
                        <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4">
                            <li>Vi phạm điều khoản sử dụng</li>
                            <li>Hoạt động gian lận hoặc bất hợp pháp</li>
                            <li>Yêu cầu của cơ quan pháp luật</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                            10. Liên Hệ
                        </h2>
                        <p className="text-slate-600 leading-relaxed mb-4">
                            Nếu có câu hỏi về các điều khoản này, vui lòng liên hệ:
                        </p>
                        <div className="bg-slate-50 p-4 rounded-lg">
                            <p className="text-slate-700">
                                <strong>Email:</strong> support@appvip.vn
                            </p>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
