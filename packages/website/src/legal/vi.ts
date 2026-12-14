// Legal text: Meta and Google reviews read these pages; change wording only on purpose, URLs never move.
import type { LegalDocuments } from "./types";

export const vi: LegalDocuments = {
	privacy: {
		title: "Chính sách quyền riêng tư",
		description:
			"Cách CommentVia thu thập, sử dụng, chia sẻ, lưu giữ và bảo vệ thông tin cho website và ứng dụng CommentVia.",
		lastUpdated: "Ngày 15 tháng 12 năm 2026",
		intro: [
			"Chính sách quyền riêng tư này giải thích cách CommentVia thu thập và sử dụng thông tin khi bạn truy cập website của chúng tôi, tạo tài khoản, kết nối các quy trình creator-commerce hoặc sử dụng công cụ tự động hóa từ bình luận đến DM của chúng tôi.",
			"Chúng tôi soạn thông báo này để nêu rõ các danh mục thông tin chúng tôi xử lý, lý do chúng tôi sử dụng thông tin đó, các dịch vụ chúng tôi dựa vào và những lựa chọn dành cho bạn.",
		],
		sections: [
			{
				title: "Thông tin chúng tôi thu thập",
				items: [
					"Thông tin tài khoản, chẳng hạn như tên, địa chỉ email, dữ liệu xác thực mật khẩu, ảnh hồ sơ và tùy chọn workspace của bạn.",
					"Thông tin tài khoản đã kết nối, chẳng hạn như mã định danh tài khoản Google, Facebook và Instagram, thông tin hồ sơ, access token, phạm vi quyền đã cấp, thời hạn token và trạng thái kết nối.",
					"Thông tin quy trình của creator, chẳng hạn như mã định danh tài khoản Instagram mà bạn kết nối, URL bài đăng hoặc Reel, từ khóa, nội dung trả lời công khai, đích liên kết DM, trạng thái quy tắc và phân tích hiệu quả gửi.",
					"Thông tin sử dụng và thiết bị, chẳng hạn như dữ liệu nhật ký, loại trình duyệt, khu vực gần đúng, các trang đã xem, tương tác với tính năng, sự kiện chẩn đoán và cookie hoặc mã định danh công nghệ tương tự.",
					"Thông tin thanh toán và gói đăng ký, nếu các gói trả phí được bật, chẳng hạn như gói, trạng thái thanh toán, hóa đơn và tham chiếu từ đơn vị xử lý thanh toán. Chúng tôi không lưu trữ đầy đủ số thẻ.",
					"Trao đổi hỗ trợ, chẳng hạn như tin nhắn bạn gửi cho chúng tôi, tệp đính kèm bạn chọn cung cấp và ngữ cảnh khắc phục sự cố liên quan.",
				],
			},
			{
				title: "Dữ liệu Instagram",
				body: [
					"Khi bạn kết nối một tài khoản Instagram chuyên nghiệp, CommentVia dùng API chính thức của Instagram với các quyền bạn chấp thuận trên chính màn hình đồng ý của Instagram. Chúng tôi chỉ thu thập những gì quy tắc từ khóa của bạn cần.",
				],
				items: [
					"Tài khoản Instagram của bạn: ID tài khoản, tên người dùng, ảnh đại diện, loại tài khoản, các quyền bạn đã cấp và một mã truy cập (access token) kèm ngày hết hạn. Mã này được mã hóa trước khi lưu và không bao giờ hiển thị cho bất kỳ ai.",
					"Bài đăng của bạn: ID, ảnh thu nhỏ và liên kết của các bài đăng và Reel gần đây, để bạn chọn quy tắc áp dụng cho bài nào.",
					"Bình luận trên bài đăng của bạn: khi ai đó bình luận, Instagram gửi cho chúng tôi ID bình luận, nội dung bình luận, ID bài đăng, thời gian, cùng ID theo phạm vi Instagram và tên người dùng của người bình luận. Chúng tôi đối chiếu bình luận với quy tắc của bạn.",
					"Tin nhắn chúng tôi gửi thay bạn: trả lời riêng và trả lời công khai cho một bình luận khớp, ID tin nhắn, trạng thái gửi và việc người đó đã trả lời hay mở link chưa.",
					"Chúng tôi không đọc các cuộc trò chuyện Instagram khác của bạn, không thu thập hồ sơ người bình luận ngoài tên người dùng và ID theo phạm vi Instagram, và không bao giờ nhắn tin cho người không bình luận từ khóa của bạn.",
				],
			},
			{
				title: "Cách chúng tôi sử dụng dữ liệu Instagram",
				body: [
					"Chúng tôi chỉ dùng dữ liệu Instagram để chạy các quy tắc bạn tạo: so khớp bình luận, gửi một trả lời riêng mà Instagram cho phép cho mỗi bình luận, đăng trả lời công khai của bạn và cho bạn thấy điều đã xảy ra trong Delivery Trail và thống kê. Chúng tôi không bán dữ liệu, không dùng cho quảng cáo, không lập hồ sơ về người bình luận, không kết hợp với dữ liệu từ nguồn khác và không dùng để huấn luyện mô hình AI. Chúng tôi chỉ chia sẻ với Instagram (để gửi trả lời của bạn) và với các nhà cung cấp dịch vụ vận hành CommentVia cho chúng tôi theo điều khoản bảo mật và bảo vệ dữ liệu.",
				],
			},
			{
				title: "Chúng tôi lưu dữ liệu Instagram trong bao lâu",
				items: [
					"Các dòng Delivery Trail (bình luận, người bình luận, trạng thái) hiển thị 7 ngày với gói Miễn phí và 90 ngày với Pro. Mọi bình luận và bản ghi gửi đều bị xóa vĩnh viễn 90 ngày sau bình luận, bất kể bạn dùng gói nào.",
					"Bình luận đang chờ nâng cấp (“tạm giữ”) hết hạn sau 7 ngày, vì Instagram không cho phép trả lời riêng sau thời gian đó.",
					"Mã truy cập của bạn được giữ khi tài khoản còn kết nối và bị xóa ngay khi bạn ngắt kết nối.",
					"Các con số không chứa dữ liệu cá nhân (ví dụ “120 bình luận khớp trong tháng 3”) có thể được giữ lại cho thống kê của bạn.",
				],
			},
			{
				title: "Ngắt kết nối và xóa dữ liệu Instagram",
				items: [
					"Ngắt kết nối trong CommentVia → Kết nối: chúng tôi xóa mã truy cập ngay và ngừng xử lý bình luận mới. Quy tắc và Trail của bạn vẫn còn cho đến khi bạn xóa hoặc chúng đạt giới hạn 90 ngày.",
					"Gỡ CommentVia khỏi Instagram (Instagram → Cài đặt → Ứng dụng và trang web): Instagram thông báo cho chúng tôi, chúng tôi xóa mã truy cập và toàn bộ dữ liệu Instagram liên kết với tài khoản đó, và gửi cho Instagram một mã xác nhận cho yêu cầu.",
					"Xóa tất cả: làm theo [hướng dẫn xóa dữ liệu](https://commentvia.com/vi/data-deletion/) hoặc gửi email tới khanhduyvt0101@gmail.com. Chúng tôi hoàn tất việc xóa trong vòng 30 ngày; bản sao lưu được ghi đè theo chu kỳ thông thường.",
					"Nếu bạn đã bình luận trên bài đăng của một nhà sáng tạo và muốn xóa dữ liệu bình luận của mình khỏi CommentVia, hãy gửi email tới khanhduyvt0101@gmail.com kèm tên người dùng Instagram; chúng tôi xóa trong vòng 30 ngày. Bản thân bình luận vẫn ở trên Instagram; chỉ nhà sáng tạo hoặc bạn mới có thể xóa nó ở đó.",
				],
			},
			{
				title: "Cách chúng tôi sử dụng thông tin",
				items: [
					"Cung cấp, bảo mật và duy trì dịch vụ CommentVia.",
					"Tạo và quản lý tài khoản, phiên đăng nhập, workspace, quy tắc, tích hợp và yêu cầu hỗ trợ.",
					"Xác thực người dùng bằng Google hoặc Facebook khi bạn chọn đăng nhập qua mạng xã hội.",
					"Gửi các liên kết được yêu cầu, hiển thị bản xem trước, đo lường hiệu suất quy tắc và cải thiện quy trình của creator.",
					"Ngăn chặn hành vi lạm dụng, khắc phục lỗi, thực thi Điều khoản của chúng tôi và bảo vệ người dùng cũng như dịch vụ.",
					"Gửi thông tin liên lạc về dịch vụ, bảo mật, thanh toán và sản phẩm.",
					"Tuân thủ các nghĩa vụ pháp lý, thuế, kế toán, nền tảng và quy định.",
				],
			},
			{
				title: "Cách chúng tôi chia sẻ thông tin",
				body: [
					"Chúng tôi không bán thông tin cá nhân. Chúng tôi chỉ chia sẻ thông tin khi cần để vận hành CommentVia, thực hiện theo hướng dẫn của bạn, tuân thủ pháp luật hoặc bảo vệ quyền lợi và sự an toàn.",
				],
				items: [
					"Các nhà cung cấp dịch vụ lưu trữ hạ tầng, xử lý xác thực, phân tích, thanh toán, hỗ trợ, email, nhật ký và hoạt động bảo mật.",
					"Các nhà cung cấp tích hợp, bao gồm Google, Meta, Facebook và Instagram, khi bạn kết nối tài khoản, đăng nhập hoặc cấu hình các quy trình phụ thuộc vào dịch vụ của các nền tảng đó.",
					"Cố vấn chuyên môn, cơ quan có thẩm quyền hoặc các bên liên quan khi thực sự cần thiết cho việc tuân thủ pháp luật, bảo mật, chuyển giao kinh doanh hoặc giải quyết tranh chấp.",
				],
			},
			{
				title: "Cookie và các công nghệ tương tự",
				body: [
					"Chúng tôi sử dụng cookie và các công nghệ tương tự cho mục đích xác thực, bảo mật, tùy chọn, phân tích và chẩn đoán sản phẩm. Bạn có thể kiểm soát cookie thông qua trình duyệt, nhưng việc tắt một số cookie có thể khiến ứng dụng không hoạt động đúng cách.",
					"Dữ liệu phân tích sản phẩm và chẩn đoán lỗi (trang đã xem, sự kiện tính năng, lỗi và hiệu năng) chỉ được thu thập trên website và ứng dụng chính thức, và được xử lý bởi dịch vụ phân tích của riêng chúng tôi. Chúng tôi không dùng công cụ phân tích, quảng cáo hay ghi lại phiên của bên thứ ba, không lưu địa chỉ IP của bạn và tôn trọng thiết lập Do Not Track của trình duyệt.",
				],
			},
			{
				title: "Trò chuyện trực tiếp",
				body: [
					"Khung chat trên website này và trong ứng dụng CommentVia không gửi gì cho đến khi bạn viết vào đó. Khi bạn viết, tin nhắn của bạn, địa chỉ email bạn cung cấp và mọi tệp, ảnh hoặc tin nhắn thoại bạn đính kèm được lưu trong hệ thống hỗ trợ của CommentVia; tệp đính kèm được lưu tại nhà cung cấp dịch vụ lưu trữ tệp của chúng tôi. Để trả lời nhanh, nội dung văn bản trong tin nhắn của bạn được gửi tới một nhà cung cấp mô hình AI, mô hình này soạn nháp hoặc viết câu trả lời dựa trên tài liệu công khai của CommentVia; những câu hỏi nó không trả lời được sẽ được chuyển cho nhà phát triển, người có thể đọc mọi cuộc trò chuyện. Các cuộc trò chuyện không được chia sẻ với bất kỳ ai khác và không được dùng cho phân tích hay quảng cáo. Cuộc trò chuyện và tệp đính kèm được lưu giữ cho đến khi bạn yêu cầu chúng tôi xóa (không có cơ chế tự động xóa; bản sao lưu duy nhất của hệ thống hỗ trợ được thay mới mỗi đêm). Khung chat lưu một mã định danh phiên trong cookie và bộ nhớ cục bộ (local storage) của trình duyệt này để cuộc trò chuyện tiếp tục khi bạn quay lại; phiên kết thúc sau 180 ngày không sử dụng. Để xóa một cuộc trò chuyện, hãy yêu cầu trong khung chat hoặc gửi email tới khanhduyvt0101@gmail.com. Phần mềm chat là mã nguồn mở theo giấy phép AGPL-3.0; mã nguồn có tại [support.khanhduy.com](https://support.khanhduy.com/static/public/licenses.html).",
				],
			},
			{
				title: "Lưu giữ",
				body: [
					"Chúng tôi lưu giữ thông tin trong thời gian cần thiết để cung cấp dịch vụ, tuân thủ nghĩa vụ pháp lý, giải quyết tranh chấp, duy trì bảo mật và thực thi thỏa thuận. Khi thông tin không còn cần thiết, chúng tôi sẽ xóa, khử định danh hoặc tổng hợp thông tin đó khi có thể thực hiện được.",
					"Dữ liệu Instagram tuân theo các thời hạn cụ thể trong “Chúng tôi lưu dữ liệu Instagram trong bao lâu” ở trên.",
				],
			},
			{
				title: "Bảo mật",
				body: [
					"Chúng tôi sử dụng các biện pháp bảo vệ về hành chính, kỹ thuật và tổ chức được thiết kế để bảo vệ thông tin. Không dịch vụ internet nào có thể đảm bảo bảo mật tuyệt đối, vì vậy vui lòng sử dụng mật khẩu mạnh, bảo vệ thiết bị của bạn và liên hệ với chúng tôi nếu bạn cho rằng tài khoản của mình có nguy cơ bị xâm phạm.",
				],
			},
			{
				title: "Lựa chọn và quyền của bạn",
				items: [
					"Bạn có thể truy cập, cập nhật, xuất hoặc xóa một số thông tin tài khoản nhất định thông qua ứng dụng hoặc bằng cách liên hệ với chúng tôi.",
					"Tùy thuộc vào nơi bạn sinh sống, bạn có thể có quyền được biết, truy cập, chỉnh sửa, xóa, hạn chế, phản đối, chuyển dữ liệu hoặc từ chối một số hoạt động xử lý nhất định.",
					"Cư dân California có thể yêu cầu thông tin về các danh mục thông tin cá nhân được thu thập, nguồn thu thập, mục đích, các tiết lộ và có thể yêu cầu chỉnh sửa hoặc xóa khi áp dụng.",
					"Người dùng tại Khu vực Kinh tế Châu Âu, Vương quốc Anh và các khu vực tương tự cũng có thể có các quyền liên quan đến cơ sở pháp lý, khiếu nại tới cơ quan giám sát và chuyển dữ liệu quốc tế.",
					"Dữ liệu Instagram: xem “Ngắt kết nối và xóa dữ liệu Instagram” ở trên.",
				],
			},
			{
				title: "Chuyển dữ liệu quốc tế",
				body: [
					"CommentVia có thể xử lý thông tin tại các quốc gia khác với nơi bạn sinh sống. Khi được yêu cầu, chúng tôi sử dụng các biện pháp bảo vệ phù hợp cho việc chuyển dữ liệu quốc tế.",
				],
			},
			{
				title: "Trẻ em",
				body: [
					"CommentVia không hướng đến trẻ em dưới 13 tuổi và chúng tôi không cố ý thu thập thông tin cá nhân từ trẻ em. Nếu bạn tin rằng một trẻ em đã cung cấp thông tin, hãy liên hệ với chúng tôi để chúng tôi có thể thực hiện hành động phù hợp.",
				],
			},
			{
				title: "Thay đổi và liên hệ",
				body: [
					"Chúng tôi có thể cập nhật Chính sách quyền riêng tư này khi dịch vụ thay đổi. Nếu các thay đổi là quan trọng, chúng tôi sẽ thực hiện các bước hợp lý để thông báo cho người dùng. Liên hệ khanhduyvt0101@gmail.com nếu bạn có yêu cầu hoặc câu hỏi về quyền riêng tư.",
				],
			},
		],
	},
	terms: {
		title: "Điều khoản dịch vụ",
		description:
			"Các quy định về việc sử dụng CommentVia, bao gồm tài khoản, sử dụng được chấp nhận, gói đăng ký, tích hợp, nội dung và trách nhiệm pháp lý.",
		lastUpdated: "Ngày 28 tháng 6 năm 2026",
		intro: [
			"Các Điều khoản dịch vụ này điều chỉnh quyền truy cập và việc sử dụng CommentVia của bạn. Bằng việc tạo tài khoản, kết nối tích hợp hoặc sử dụng dịch vụ, bạn đồng ý với các Điều khoản này.",
			"Nếu bạn sử dụng CommentVia cho một công ty hoặc khách hàng, bạn xác nhận rằng bạn có thẩm quyền chấp nhận các Điều khoản này thay mặt cho tổ chức đó.",
		],
		sections: [
			{
				title: "Dịch vụ",
				body: [
					"CommentVia cung cấp các công cụ để nhà sáng tạo nội dung và doanh nghiệp cấu hình quy trình từ bình luận Instagram đến DM, quản lý quy tắc từ khóa, xem trước phản hồi và xem xét phân tích hiệu suất. Các tính năng có thể thay đổi khi chúng tôi cải thiện dịch vụ hoặc đáp ứng các yêu cầu của nền tảng.",
				],
			},
			{
				title: "Tài khoản và Bảo mật",
				items: [
					"Bạn phải cung cấp thông tin tài khoản chính xác và luôn cập nhật thông tin đó.",
					"Bạn chịu trách nhiệm về hoạt động trong tài khoản của mình và việc bảo vệ mật khẩu, phiên đăng nhập cũng như các tài khoản đã kết nối.",
					"Bạn phải thông báo cho chúng tôi kịp thời nếu nghi ngờ có truy cập trái phép hoặc hành vi sử dụng sai mục đích.",
				],
			},
			{
				title: "Nội dung và Dữ liệu của bạn",
				body: [
					"Bạn giữ quyền sở hữu đối với nội dung và dữ liệu bạn gửi đến CommentVia, bao gồm văn bản quy tắc, liên kết, từ khóa, cấu hình tài khoản và dữ liệu quy trình đã kết nối. Bạn cấp cho CommentVia các quyền cần thiết để lưu trữ, xử lý, truyền tải, hiển thị và sử dụng nội dung đó nhằm cung cấp và cải thiện dịch vụ.",
				],
			},
			{
				title: "Sử dụng được chấp nhận",
				items: [
					"Không sử dụng CommentVia cho spam, tin nhắn lừa đảo, quảng bá trái pháp luật, quấy rối hoặc nội dung vi phạm quy tắc của nền tảng.",
					"Không đảo ngược kỹ thuật, gây quá tải, thu thập dữ liệu, làm gián đoạn hoặc vượt qua các biện pháp kiểm soát bảo mật của dịch vụ.",
					"Không tải lên mã độc hoặc sử dụng CommentVia để truyền tải tài liệu gây hại, vi phạm quyền hoặc bất hợp pháp.",
					"Không trình bày sai lệch về danh tính, quyền hạn, sản phẩm, giá cả hoặc mối liên kết của bạn.",
				],
			},
			{
				title: "Instagram và Nền tảng của bên thứ ba",
				body: [
					"CommentVia phụ thuộc vào các dịch vụ của bên thứ ba như Meta và Instagram. Việc bạn sử dụng các dịch vụ đó chịu sự điều chỉnh của các điều khoản, chính sách, quyền, quy trình xét duyệt, giới hạn tần suất và tính khả dụng của họ. Chúng tôi không chịu trách nhiệm về các thay đổi, sự cố ngừng hoạt động, hành động đối với tài khoản hoặc quyết định cấp quyền của nền tảng bên thứ ba.",
				],
			},
			{
				title: "Gói đăng ký và Thanh toán",
				body: [
					"Nếu có cung cấp các gói trả phí, phí, kỳ thanh toán, điều khoản gia hạn và mức sử dụng bao gồm sẽ được hiển thị khi thanh toán hoặc trong ứng dụng. Trừ khi có quy định khác, gói đăng ký sẽ tự động gia hạn cho đến khi bị hủy. Có thể áp dụng thuế. Các khoản thanh toán có thể được xử lý bởi nhà cung cấp bên thứ ba.",
				],
			},
			{
				title: "Tính năng Beta",
				body: [
					"Chúng tôi có thể cung cấp bản xem trước, tính năng beta, mẫu hoặc tích hợp thử nghiệm. Những nội dung này có thể được thay đổi, giới hạn hoặc ngừng cung cấp bất kỳ lúc nào và có thể kém ổn định hơn các tính năng được cung cấp rộng rãi.",
				],
			},
			{
				title: "Tạm ngừng và Chấm dứt",
				body: [
					"Bạn có thể ngừng sử dụng CommentVia bất cứ lúc nào. Chúng tôi có thể tạm ngừng hoặc chấm dứt quyền truy cập nếu bạn vi phạm các Điều khoản này, tạo ra rủi ro bảo mật hoặc pháp lý, không thanh toán các khoản nợ, hoặc sử dụng dịch vụ theo cách có thể gây hại cho người dùng, nền tảng hoặc CommentVia.",
				],
			},
			{
				title: "Tuyên bố miễn trừ trách nhiệm",
				body: [
					"CommentVia được cung cấp trên cơ sở “nguyên trạng” và “tùy theo khả năng cung cấp”. Chúng tôi không đảm bảo tính khả dụng không gián đoạn, kết quả bán hàng cụ thể, phê duyệt của nền tảng, việc gửi tin nhắn hoặc hoạt động không có lỗi.",
				],
			},
			{
				title: "Giới hạn trách nhiệm",
				body: [
					"Trong phạm vi tối đa được pháp luật cho phép, CommentVia sẽ không chịu trách nhiệm đối với các thiệt hại gián tiếp, ngẫu nhiên, đặc biệt, mang tính hệ quả, mang tính răn đe hoặc trừng phạt, hoặc đối với lợi nhuận, doanh thu, uy tín, dữ liệu hoặc cơ hội kinh doanh bị mất. Tổng trách nhiệm của chúng tôi đối với các khiếu nại liên quan đến dịch vụ được giới hạn ở số tiền bạn đã thanh toán cho CommentVia cho dịch vụ trong 12 tháng trước khi phát sinh khiếu nại.",
				],
			},
			{
				title: "Thay đổi và Liên hệ",
				body: [
					"Chúng tôi có thể cập nhật các Điều khoản này khi dịch vụ thay đổi. Việc tiếp tục sử dụng sau khi cập nhật đồng nghĩa với việc bạn chấp nhận các Điều khoản đã sửa đổi. Liên hệ khanhduyvt0101@gmail.com nếu bạn có câu hỏi về các Điều khoản này.",
				],
			},
		],
	},
	"data-deletion": {
		title: "Hướng dẫn xóa dữ liệu",
		description:
			"Cách yêu cầu xóa tài khoản CommentVia và dữ liệu kết nối Meta, Instagram, Facebook và Google.",
		lastUpdated: "Ngày 15 tháng 12 năm 2026",
		intro: [
			"Bạn có thể yêu cầu xóa dữ liệu tài khoản CommentVia và dữ liệu nền tảng đã kết nối của mình bất kỳ lúc nào.",
			"Trang này được cung cấp cho Meta App Review, xác minh Google OAuth và người dùng muốn xóa dữ liệu liên quan đến các tài khoản Instagram, Facebook hoặc Google đã kết nối.",
		],
		sections: [
			{
				title: "Tự xóa",
				items: [
					"Ngắt kết nối: trong CommentVia, mở Kết nối và ngắt kết nối tài khoản. Chúng tôi xóa mã truy cập ngay và ngừng xử lý bình luận mới.",
					"Gỡ CommentVia khỏi Instagram: trong Instagram, vào Cài đặt → Ứng dụng và trang web rồi gỡ CommentVia. Instagram thông báo cho chúng tôi và chúng tôi xóa mã truy cập cùng toàn bộ dữ liệu Instagram liên kết với tài khoản đó.",
					"Để xóa tất cả, bao gồm cả tài khoản CommentVia, hãy làm theo “Cách yêu cầu xóa” bên dưới.",
				],
			},
			{
				title: "Cách yêu cầu xóa",
				items: [
					"Gửi email đến khanhduyvt0101@gmail.com từ địa chỉ email liên kết với tài khoản CommentVia của bạn.",
					"Sử dụng dòng tiêu đề: CommentVia data deletion request.",
					"Cho chúng tôi biết bạn muốn chỉ xóa dữ liệu nền tảng đã kết nối hay xóa toàn bộ tài khoản CommentVia của mình.",
				],
			},
			{
				title: "Những gì chúng tôi xóa",
				items: [
					"Thông tin hồ sơ tài khoản, tùy chọn workspace, phiên đăng nhập và hồ sơ xác thực trong phạm vi pháp luật cho phép.",
					"Mã định danh và token của tài khoản Instagram, Facebook và Google đã kết nối được CommentVia lưu trữ.",
					"Quy tắc tự động hóa, URL bài đăng, từ khóa, phản hồi công khai, đích liên kết DM và phân tích liên quan gắn với workspace của bạn.",
				],
			},
			{
				title: "Nếu bạn đã bình luận trên bài đăng của một nhà sáng tạo",
				body: [
					"Nếu bạn đã bình luận trên bài đăng của một nhà sáng tạo dùng CommentVia và muốn xóa dữ liệu bình luận của mình khỏi CommentVia, hãy gửi email tới khanhduyvt0101@gmail.com kèm tên người dùng Instagram; chúng tôi xóa trong vòng 30 ngày. Bản thân bình luận vẫn ở trên Instagram; chỉ nhà sáng tạo hoặc bạn mới có thể xóa nó ở đó.",
				],
			},
			{
				title: "Callback xóa dữ liệu của Meta",
				body: [
					"Khi Meta gửi yêu cầu xóa dữ liệu đã ký, CommentVia xác minh yêu cầu và trả về mã xác nhận kèm URL trạng thái. Sau đó, chúng tôi xóa dữ liệu liên quan đến người dùng Meta hoặc tài khoản doanh nghiệp đã kết nối nếu dữ liệu đó tồn tại trong hệ thống của chúng tôi.",
				],
			},
			{
				title: "Ngoại lệ về lưu giữ",
				body: [
					"Chúng tôi có thể lưu giữ một số hồ sơ giới hạn khi cần thiết cho mục đích bảo mật, phòng chống gian lận, tuân thủ pháp luật, kế toán, giải quyết tranh chấp hoặc khôi phục sao lưu. Các hồ sơ được lưu giữ sẽ bị xóa hoặc khử định danh khi không còn cần thiết.",
				],
			},
			{
				title: "Thời gian xử lý",
				body: [
					"Chúng tôi đặt mục tiêu hoàn tất các yêu cầu xóa trong vòng 30 ngày, trừ khi pháp luật, việc rà soát bảo mật hoặc xác minh của nền tảng yêu cầu thời gian dài hơn.",
				],
			},
		],
	},
};
