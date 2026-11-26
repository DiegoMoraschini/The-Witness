import bg from "../assets/ss_fabb0939200a1f2bbb40b775c8e07645f21dc44a.png"
import titleImg from "../assets/logo_2x.png"

export default function TitleSlide() {
    return(
        <section className="slide" style={{ backgroundImage: `url(${bg})`}}>
            <img src={titleImg} alt="The Witness" className="title-img" />
        </section>
    )
}