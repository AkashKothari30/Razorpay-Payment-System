package com.cfs.NotificationService.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Kafka kafka = new Kafka();
    private final Mail mail = new Mail();


    public Kafka getKafka(){
        return kafka;
    }
    public Mail getMail(){
        return mail;
    }


    public static class Kafka {
        public String getTopic() {
            return topic;
        }

        public void setTopic(String topic) {
            this.topic = topic;
        }

        private String topic;
    }

    public static  class Mail{
        private boolean enabled;

        public String getForm() {
            return form;
        }

        public void setForm(String form) {
            this.form = form;
        }

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        private String form;
    }
}
